const db = require("../config/db");
const orderModel = require("../models/orderModel");
const notificationModel = require("../models/notificationModel");
const userModel = require("../models/userModel");
const emailService = require("../services/emailService");
const { validateIndianAddress } = require("../utils/indianAddressValidator");
const {
    isValidUpiId,
    buildPaymentReference,
    buildUpiPaymentUri,
    generateUpiQrBuffer,
    generateUpiQrDataUrl
} = require("../utils/upiHelper");

const decimalRegex = /^\d+(\.\d{1,3})?$/;

const formatDeliveryAddress = (order) => {
    const parts = [
        order?.delivery_address,
        order?.delivery_village,
        order?.delivery_taluka,
        order?.delivery_district,
        order?.delivery_state
    ]
        .map((v) => (v ? String(v).trim() : ""))
        .filter(Boolean);
    const base = parts.join(", ");
    const pincode = order?.delivery_pincode ? String(order.delivery_pincode).trim() : "";
    if (!base && !pincode) return "Not provided";
    return pincode ? `${base} - ${pincode}` : base;
};

/**
 * Sends an email without throwing or rolling back database changes.
 * Returns { sent, recipient, error? } for logging and API response transparency.
 */
const deliverEmailSafely = async (contextLabel, mailOptions) => {
    const recipient = mailOptions?.to ? String(mailOptions.to).trim() : "";
    if (!recipient) {
        console.warn(`⚠️ [Email Skipped] ${contextLabel}: No registered email address.`);
        return { sent: false, recipient: null, error: "Recipient has no registered email address." };
    }
    try {
        await emailService.sendEmail(mailOptions);
        return { sent: true, recipient };
    } catch (err) {
        console.error(`❌ [Email Delivery Failed] ${contextLabel} (to=${recipient}): ${err.message}`);
        return { sent: false, recipient, error: err.message };
    }
};

// ==========================================
// ADD ORDER
// Create order with payment method (UPI / COD)
// ==========================================

exports.addOrder = async (req, res) => {
    const buyerId = req.user.user_id;

    const {
        farmer_id,
        crop_id,
        quantity,
        price_per_unit,
        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode,
        delivery_instructions,
        payment_method,
        transaction_id
    } = req.body || {};

    if (!farmer_id || !crop_id || quantity === undefined) {
        return res.status(400).json({
            success: false,
            message: "farmer_id, crop_id, and quantity are required."
        });
    }

    if (
        !delivery_name ||
        !delivery_phone ||
        !delivery_address ||
        !delivery_village ||
        !delivery_taluka ||
        !delivery_district ||
        !delivery_state ||
        !delivery_pincode
    ) {
        return res.status(400).json({
            success: false,
            message: "Complete delivery address (name, phone, address, village, taluka, district, state, pincode) is required."
        });
    }

    const numericQuantity = Number(quantity);

    // Number validations: positive, max 3 decimals
    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be greater than zero. Negative weights are strictly not allowed."
        });
    }

    if (!decimalRegex.test(String(quantity).trim())) {
        return res.status(400).json({
            success: false,
            message: "Order quantity can have at most 3 digits after the decimal point (e.g. 10.500)."
        });
    }

    if (price_per_unit !== undefined) {
        const numericPrice = Number(price_per_unit);
        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
            return res.status(400).json({
                success: false,
                message: "Price must be greater than zero. Negative prices are not allowed."
            });
        }

        if (!decimalRegex.test(String(price_per_unit).trim())) {
            return res.status(400).json({
                success: false,
                message: "Price can have at most 3 digits after the decimal point."
            });
        }
    }

    if (!/^[0-9]{10}$/.test(String(delivery_phone))) {
        return res.status(400).json({
            success: false,
            message: "Delivery phone number must contain exactly 10 digits."
        });
    }

    // Geocoding and Indian address validation
    const addressValidation = await validateIndianAddress({
        delivery_state,
        delivery_district,
        delivery_pincode
    });

    if (!addressValidation.valid) {
        return res.status(400).json({
            success: false,
            message: addressValidation.message
        });
    }

    // Payment Processing (UPI vs COD) - always start as PENDING; never mark paid on creation
    const selectedPaymentMethod = String(payment_method || "COD").toUpperCase() === "UPI" ? "UPI" : "COD";
    const finalPaymentStatus = "PENDING";
    const finalTransactionId = null;

    // Verify the crop exists and fetch authoritative price, stock, and farmer_id from DB
    db.query(
        "SELECT crop_id, farmer_id, crop_name, price, quantity, status FROM crops WHERE crop_id = ? LIMIT 1",
        [crop_id],
        (cropErr, cropRows) => {
            if (cropErr) {
                console.error("Crop lookup error during order placement:", cropErr);
                return res.status(500).json({
                    success: false,
                    message: "Unable to verify crop details."
                });
            }

            if (!cropRows || cropRows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Selected crop was not found."
                });
            }

            const crop = cropRows[0];
            if (crop.status !== "active") {
                return res.status(400).json({
                    success: false,
                    message: "This crop is currently unavailable for ordering."
                });
            }

            if (Number(crop.farmer_id) !== Number(farmer_id)) {
                return res.status(400).json({
                    success: false,
                    message: "Farmer does not match the selected crop."
                });
            }

            const availableStock = Number(crop.quantity);
            if (!Number.isFinite(availableStock) || numericQuantity > availableStock) {
                return res.status(400).json({
                    success: false,
                    message: `Requested quantity (${numericQuantity}) exceeds available crop stock (${availableStock}).`
                });
            }

            // Never trust price/amount sent by frontend: compute from authoritative DB crop price
            const authoritativePrice = Number(crop.price);
            const totalAmount = Number((numericQuantity * authoritativePrice).toFixed(2));

            const orderData = {
                buyer_id: buyerId,
                farmer_id: crop.farmer_id,
                crop_id: crop.crop_id,
                quantity: numericQuantity,
                price_per_unit: authoritativePrice,
                total_amount: totalAmount,
                delivery_name,
                delivery_phone,
                delivery_address,
                delivery_village,
                delivery_taluka,
                delivery_district,
                delivery_state,
                delivery_pincode,
                delivery_instructions: delivery_instructions || "",
                payment_method: selectedPaymentMethod,
                payment_status: finalPaymentStatus,
                transaction_id: finalTransactionId,
                payment_reference: null
            };

            orderModel.addOrder(orderData, (err, result) => {
                if (err) {
                    console.error("Add order error:", err);
                    return res.status(500).json({
                        success: false,
                        message: "Unable to place order: " + err.message
                    });
                }

                const orderId = result.insertId;

                orderModel.getOrderById(orderId, async (orderError, orders) => {
                    if (orderError || !orders || orders.length === 0) {
                        console.error("Order lookup for notifications failed:", orderError);
                        return res.status(201).json({
                            success: true,
                            message: "Order placed successfully.",
                            order_id: orderId,
                            total_amount: totalAmount,
                            status: "pending",
                            payment_method: selectedPaymentMethod,
                            payment_status: finalPaymentStatus,
                            transaction_id: finalTransactionId
                        });
                    }

                    const order = orders[0];
                    const orderStatus = order.status || "pending";
                    const deliveryAddressText = formatDeliveryAddress(order);
                    const paymentDesc = selectedPaymentMethod === "UPI"
                        ? "UPI (Online QR Payment pending acceptance)"
                        : "Cash on Delivery (Pending delivery)";

                    // Notify Farmer with order details, delivery address, and payment method
                    const farmerMsg = `${order.buyer_name || "A buyer"} placed an order for ${
                        order.crop_name || "your crop"
                    }. Quantity: ${order.quantity} ${
                        order.unit || "units"
                    }. Total: ₹${order.total_amount}. Payment Method: ${selectedPaymentMethod}. Delivery Address: ${deliveryAddressText}.`;

                    const farmerEmailPromise = deliverEmailSafely(
                        `New order #${order.order_id} -> Farmer (user_id=${order.farmer_id})`,
                        {
                            to: order.farmer_email,
                            subject: "New Order Received – SmartFarm",
                            text: [
                                `Dear ${order.farmer_name || "Farmer"},`,
                                "",
                                `You have received a new order on SmartFarm.`,
                                `Order ID: #${order.order_id}`,
                                `Order Status: Pending`,
                                `Farmer Name: ${order.farmer_name || "Farmer"}`,
                                `Buyer Name: ${order.buyer_name || "Buyer"}`,
                                `Buyer Email: ${order.buyer_email || "Not provided"}`,
                                `Crop Name: ${order.crop_name}`,
                                `Ordered Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                                `Price per Unit: ₹${order.price_per_unit} / ${order.unit || "Kg"}`,
                                `Total Amount: ₹${order.total_amount}`,
                                `Delivery Address: ${deliveryAddressText}`,
                                `Payment Method: ${order.payment_method === "UPI" ? "UPI (Online QR Payment)" : "Cash on Delivery (COD)"}`,
                                "",
                                "Please log in to your SmartFarm Farmer Dashboard to Accept or Reject this order.",
                                "",
                                "Regards,",
                                "SmartFarm Team"
                            ].join("\n"),
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden; color: #1e293b; background-color: #ffffff;">
                                    <div style="background: #16a34a; padding: 20px 24px; color: #ffffff;">
                                        <h2 style="margin: 0; font-size: 20px;">New Order Received – SmartFarm</h2>
                                        <p style="margin: 4px 0 0 0; font-size: 13px; color: #dcfce7;">Order #${order.order_id} • Status: <strong>Pending</strong></p>
                                    </div>
                                    <div style="padding: 24px;">
                                        <p style="margin-top: 0;">Dear <strong>${order.farmer_name || "Farmer"}</strong>,</p>
                                        <p>You have received a new purchase order from <strong>${order.buyer_name || "Buyer"}</strong> (${order.buyer_email || "Email not provided"}).</p>
                                        <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #bbf7d0;">
                                            <h4 style="margin: 0 0 10px 0; color: #14532d;">Order Details</h4>
                                            <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                            <p style="margin: 4px 0;"><strong>Order Status:</strong> Pending</p>
                                            <p style="margin: 4px 0;"><strong>Farmer Name:</strong> ${order.farmer_name || "Farmer"}</p>
                                            <p style="margin: 4px 0;"><strong>Buyer Name:</strong> ${order.buyer_name || "Buyer"}</p>
                                            <p style="margin: 4px 0;"><strong>Buyer Email:</strong> ${order.buyer_email || "Not provided"}</p>
                                            <p style="margin: 4px 0;"><strong>Crop Name:</strong> ${order.crop_name}</p>
                                            <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                            <p style="margin: 4px 0;"><strong>Price per Unit:</strong> ₹${order.price_per_unit} / ${order.unit || "Kg"}</p>
                                            <p style="margin: 4px 0;"><strong>Total Amount:</strong> ₹${order.total_amount}</p>
                                            <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${order.payment_method === "UPI" ? "UPI (Online QR Payment)" : "Cash on Delivery (COD)"}</p>
                                        </div>
                                        <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #e2e8f0;">
                                            <h4 style="margin: 0 0 8px 0; color: #0f172a;">Delivery Address</h4>
                                            <p style="margin: 4px 0;"><strong>Recipient:</strong> ${order.delivery_name || order.buyer_name}</p>
                                            <p style="margin: 4px 0;"><strong>Address:</strong> ${deliveryAddressText}</p>
                                            ${order.delivery_instructions ? `<p style="margin: 4px 0;"><strong>Instructions:</strong> ${order.delivery_instructions}</p>` : ""}
                                        </div>
                                        <div style="background: #fefce8; border: 1px solid #fef08a; padding: 12px; border-radius: 8px; margin: 16px 0; color: #854d0e;">
                                            <strong>Action Required:</strong> Please log in to your SmartFarm Farmer Dashboard to <strong>Accept</strong> or <strong>Reject</strong> this order.
                                        </div>
                                        <p style="margin: 20px 0 4px 0; color: #334155;">Regards,<br><strong>SmartFarm Team</strong></p>
                                    </div>
                                    <div style="background: #f8fafc; padding: 12px 24px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; text-align: center;">
                                        SmartFarm Agricultural Marketplace • Automated Order Notification
                                    </div>
                                </div>
                            `
                        }
                    );

                    const buyerEmailPromise = deliverEmailSafely(
                        `Order confirmation #${order.order_id} -> Buyer (user_id=${order.buyer_id})`,
                        {
                            to: order.buyer_email,
                            subject: "Your Order Has Been Placed – SmartFarm",
                            text: [
                                `Dear ${order.buyer_name || "Buyer"},`,
                                "",
                                `Thank you for ordering with SmartFarm! Your order has been placed successfully.`,
                                `Order ID: #${order.order_id}`,
                                `Crop Name: ${order.crop_name}`,
                                `Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                                `Total Amount: ₹${order.total_amount}`,
                                `Farmer Name: ${order.farmer_name || "Farmer"}`,
                                `Order Status: Pending Farmer Approval`,
                                `Delivery Address: ${deliveryAddressText}`,
                                "",
                                "You will receive another email notification once the farmer accepts or rejects your order.",
                                "",
                                "Regards,",
                                "SmartFarm Team"
                            ].join("\n"),
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden; color: #1e293b; background-color: #ffffff;">
                                    <div style="background: #16a34a; padding: 20px 24px; color: #ffffff;">
                                        <h2 style="margin: 0; font-size: 20px;">Your Order Has Been Placed – SmartFarm</h2>
                                        <p style="margin: 4px 0 0 0; font-size: 13px; color: #dcfce7;">Order #${order.order_id} • Status: <strong>Pending Farmer Approval</strong></p>
                                    </div>
                                    <div style="padding: 24px;">
                                        <p style="margin-top: 0;">Dear <strong>${order.buyer_name || "Buyer"}</strong>,</p>
                                        <p>Your order for <strong>${order.crop_name}</strong> from farmer <strong>${order.farmer_name || "Farmer"}</strong> has been placed successfully.</p>
                                        <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #bbf7d0;">
                                            <h4 style="margin: 0 0 10px 0; color: #14532d;">Order Summary</h4>
                                            <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                            <p style="margin: 4px 0;"><strong>Crop Name:</strong> ${order.crop_name}</p>
                                            <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                            <p style="margin: 4px 0;"><strong>Total Amount:</strong> ₹${order.total_amount}</p>
                                            <p style="margin: 4px 0;"><strong>Farmer Name:</strong> ${order.farmer_name || "Farmer"}</p>
                                            <p style="margin: 4px 0;"><strong>Order Status:</strong> Pending Farmer Approval</p>
                                            <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${order.payment_method === "UPI" ? "UPI Payment (QR Code will be sent upon farmer approval)" : "Cash on Delivery (Pay upon delivery)"}</p>
                                            <p style="margin: 4px 0;"><strong>Delivery Address:</strong> ${deliveryAddressText}</p>
                                        </div>
                                        <p style="color: #475569;">The farmer has been notified and will review your order shortly. You will receive another email once the farmer accepts or rejects your order.</p>
                                        <p style="margin: 20px 0 4px 0; color: #334155;">Regards,<br><strong>SmartFarm Team</strong></p>
                                    </div>
                                    <div style="background: #f8fafc; padding: 12px 24px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; text-align: center;">
                                        SmartFarm Agricultural Marketplace • Automated Order Notification
                                    </div>
                                </div>
                            `
                        }
                    );

                    const [farmerEmailStatus, buyerEmailStatus] = await Promise.all([
                        farmerEmailPromise,
                        buyerEmailPromise
                    ]);

                    notificationModel.createNotification(
                        order.farmer_id,
                        order.order_id,
                        "order_placed",
                        "New Order Received",
                        farmerMsg,
                        (farmerNotificationError) => {
                            if (farmerNotificationError) {
                                console.error("Farmer notification error:", farmerNotificationError);
                            }

                            // Notify Admin
                            notificationModel.createAdminNotification(
                                order.order_id,
                                "admin_order_placed",
                                "New Order Placed",
                                `${order.buyer_name || "A buyer"} placed an order for ${
                                    order.crop_name || "a crop"
                                }. Quantity: ${order.quantity}. Total: ₹${
                                    order.total_amount
                                }. Payment: ${paymentDesc}.`,
                                (adminNotificationError) => {
                                    if (adminNotificationError) {
                                        console.error("Admin notification error:", adminNotificationError);
                                    }

                                    return res.status(201).json({
                                        success: true,
                                        message: "Order placed successfully.",
                                        order_id: orderId,
                                        total_amount: totalAmount,
                                        status: "pending",
                                        payment_method: selectedPaymentMethod,
                                        payment_status: finalPaymentStatus,
                                        transaction_id: finalTransactionId,
                                        emailNotification: {
                                            farmer: farmerEmailStatus,
                                            buyer: buyerEmailStatus
                                        }
                                    });
                                }
                            );
                        },
                        { skipEmail: true }
                    );
                });
            });
        }
    );
};

// ==========================================
// GET BUYER ORDERS
// ==========================================

exports.getBuyerOrders = (req, res) => {
    const buyerId = req.user.user_id;

    orderModel.getBuyerOrders(buyerId, (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        return res.status(200).json({
            success: true,
            count: result.length,
            data: result
        });
    });
};

// ==========================================
// GET FARMER ORDERS
// ==========================================

exports.getFarmerOrders = (req, res) => {
    const farmerId = req.user.user_id;

    orderModel.getFarmerOrders(farmerId, (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        return res.status(200).json({
            success: true,
            count: result.length,
            data: result
        });
    });
};

// ==========================================
// GET ORDER BY ID
// ==========================================

exports.getOrderById = (req, res) => {
    const orderId = req.params.id;

    orderModel.getOrderById(orderId, (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (!result || result.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const order = result[0];
        if (
            req.user.role !== "admin" &&
            Number(order.buyer_id) !== Number(req.user.user_id) &&
            Number(order.farmer_id) !== Number(req.user.user_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this order."
            });
        }

        return res.status(200).json({
            success: true,
            data: order
        });
    });
};

// ==========================================
// GET DYNAMIC UPI QR CODE FOR ORDER
// ==========================================

exports.getOrderUpiQr = (req, res) => {
    const orderId = req.params.id;

    orderModel.getOrderById(orderId, async (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (!result || result.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const order = result[0];
        if (
            req.user.role !== "admin" &&
            Number(order.buyer_id) !== Number(req.user.user_id) &&
            Number(order.farmer_id) !== Number(req.user.user_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access payment details for this order."
            });
        }

        if (String(order.payment_method || "").toUpperCase() !== "UPI") {
            return res.status(400).json({
                success: false,
                message: "This order does not use UPI payment."
            });
        }

        if (!["accepted", "awaiting_payment", "paid", "completed"].includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: `UPI QR code is available only after the farmer accepts the order (current status: ${order.status}).`
            });
        }

        if (!isValidUpiId(order.farmer_upi_id)) {
            return res.status(400).json({
                success: false,
                message: "Farmer has not configured a valid registered UPI ID yet."
            });
        }

        try {
            const paymentRef = order.payment_reference || buildPaymentReference(order.order_id);
            const upiUri = buildUpiPaymentUri({
                upiId: order.farmer_upi_id,
                farmerName: order.farmer_name,
                amount: order.total_amount,
                orderId: order.order_id,
                paymentRef
            });
            const qrDataUrl = await generateUpiQrDataUrl(upiUri);

            return res.status(200).json({
                success: true,
                data: {
                    order_id: order.order_id,
                    farmer_id: order.farmer_id,
                    farmer_name: order.farmer_name,
                    farmer_phone: order.farmer_phone || null,
                    upi_id: order.farmer_upi_id,
                    total_amount: Number(order.total_amount).toFixed(2),
                    payment_reference: paymentRef,
                    payment_status: order.payment_status,
                    upi_uri: upiUri,
                    qr_data_url: qrDataUrl
                }
            });
        } catch (qrErr) {
            console.error(`QR generation error for order #${order.order_id}:`, qrErr.message);
            return res.status(500).json({
                success: false,
                message: "Unable to generate UPI payment QR code."
            });
        }
    });
};

// ==========================================
// UPDATE ORDER STATUS
// ==========================================

exports.updateOrderStatus = (req, res) => {
    const orderId = req.params.id;
    const newStatus = req.body.status;
    const userId = req.user.user_id;

    const allowedStatuses = [
        "pending",
        "accepted",
        "rejected",
        "awaiting_payment",
        "paid",
        "out_for_delivery",
        "completed",
        "cancelled"
    ];

    if (!newStatus || !allowedStatuses.includes(newStatus)) {
        return res.status(400).json({
            success: false,
            message: "Invalid order status."
        });
    }

    orderModel.getOrderById(orderId, (getError, orders) => {
        if (getError) {
            return res.status(500).json({
                success: false,
                message: getError.message
            });
        }

        if (!orders || orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const order = orders[0];
        const oldStatus = order.status;
        const actorFarmerId = req.user.role === "admin" ? order.farmer_id : userId;

        // Authorization checks
        if (
            ["accepted", "rejected", "out_for_delivery", "completed"].includes(newStatus) &&
            Number(order.farmer_id) !== Number(userId) &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this order."
            });
        }

        // Prevent duplicate status updates and duplicate emails
        if (oldStatus === newStatus) {
            return res.status(409).json({
                success: false,
                message: `Order is already in '${oldStatus}' status.`
            });
        }

        if (
            ["accepted", "rejected"].includes(newStatus) &&
            oldStatus !== "pending"
        ) {
            return res.status(409).json({
                success: false,
                message: `Only pending orders can be ${newStatus}.`
            });
        }

        // ACCEPT: deduct stock and set status
        if (newStatus === "accepted") {
            const acceptFn = typeof orderModel.acceptOrderWithStock === "function"
                ? orderModel.acceptOrderWithStock
                : orderModel.acceptOrderAndDeductStock;

            if (!acceptFn) {
                return res.status(500).json({
                    success: false,
                    message: "Order acceptance function is missing."
                });
            }

            return acceptFn(orderId, actorFarmerId, (acceptError, result) => {
                if (acceptError) {
                    return res.status(500).json({
                        success: false,
                        message: acceptError.message
                    });
                }

                if (result?.notFound) {
                    return res.status(404).json({
                        success: false,
                        message: "Order not found."
                    });
                }

                if (result?.unauthorized) {
                    return res.status(403).json({
                        success: false,
                        message: "You are not authorized to accept this order."
                    });
                }

                if (result?.notPending) {
                    return res.status(409).json({
                        success: false,
                        message: `Only pending orders can be accepted. Current status is '${result.currentStatus}'.`
                    });
                }

                if (result?.missingFarmerUpiId) {
                    return res.status(400).json({
                        success: false,
                        code: "MISSING_UPI_ID",
                        message: "Please add your valid UPI ID (e.g. yourname@okaxis) in My Profile before accepting UPI orders."
                    });
                }

                if (result?.cropNotFound) {
                    return res.status(404).json({
                        success: false,
                        message: "Associated crop was not found."
                    });
                }

                if (result?.insufficientStock) {
                    return res.status(409).json({
                        success: false,
                        message: `Insufficient crop stock. Available: ${result.availableStock}, requested: ${result.requestedQuantity}`
                    });
                }

                if (!result?.success) {
                    return res.status(400).json({
                        success: false,
                        message: "Unable to accept order."
                    });
                }

                const isUPI = String(order.payment_method || "").toUpperCase() === "UPI";
                const resultingStatus = result?.status || "accepted";
                const paymentRef = result?.paymentReference || buildPaymentReference(order.order_id);
                const farmerUpiId = result?.farmerUpiId || order.farmer_upi_id;
                const farmerDisplayName = result?.farmerName || order.farmer_name || "Farmer";
                const payableAmount = Number(order.total_amount).toFixed(2);
                const deliveryAddressText = formatDeliveryAddress(order);

                // Fetch buyer's registered email from users table using order.buyer_id
                userModel.findUserById(order.buyer_id, async (uErr, uRows) => {
                    let emailStatus = { sent: false, recipient: null, error: "Email not sent." };

                    if (uErr) {
                        console.error(`Error fetching buyer email for order #${order.order_id}:`, uErr.message);
                        emailStatus = { sent: false, recipient: null, error: uErr.message };
                    } else {
                        const buyer = uRows?.[0];
                        const buyerEmail = buyer?.email || order.buyer_email || null;
                        const buyerName = buyer?.full_name || order.buyer_name || "Buyer";

                        if (!buyerEmail) {
                            console.warn(`Order #${order.order_id} accepted: Buyer user_id=${order.buyer_id} has no registered email.`);
                            emailStatus = { sent: false, recipient: null, error: "Buyer has no registered email address." };
                        } else if (isUPI) {
                            try {
                                const upiUri = buildUpiPaymentUri({
                                    upiId: farmerUpiId,
                                    farmerName: farmerDisplayName,
                                    amount: order.total_amount,
                                    orderId: order.order_id,
                                    paymentRef
                                });
                                const qrBuffer = await generateUpiQrBuffer(upiUri);
                                const qrCid = `smartfarm-upi-qr-${order.order_id}`;

                                emailStatus = await deliverEmailSafely(
                                    `Order accepted #${order.order_id} (UPI QR) -> Buyer (user_id=${order.buyer_id})`,
                                    {
                                        to: buyerEmail,
                                        subject: "Your SmartFarm Order Has Been Accepted",
                                        text: [
                                            `Dear ${buyerName},`,
                                            "",
                                            `Your order #${order.order_id} for ${order.crop_name} has been accepted by farmer ${farmerDisplayName}.`,
                                            `Order Status: Accepted`,
                                            `Payment Status: Pending`,
                                            `Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                                            `Total Amount: ₹${payableAmount}`,
                                            `Delivery Address: ${deliveryAddressText}`,
                                            `Farmer UPI ID: ${farmerUpiId}`,
                                            `Order Payment Reference: ${paymentRef}`,
                                            `UPI Link: ${upiUri}`,
                                            "",
                                            "Instructions:",
                                            "1. Log in to your SmartFarm Buyer Dashboard (or open Google Pay, PhonePe, Paytm, BHIM) and scan the UPI QR code to complete payment.",
                                            "2. Confirm the payee name and exact amount before paying.",
                                            "3. After paying, submit your 12-digit UPI Transaction Reference / UTR in your SmartFarm Buyer Dashboard for verification.",
                                            "",
                                            "Regards,",
                                            "SmartFarm Team"
                                        ].join("\n"),
                                        html: `
                                            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden; color: #1e293b; background-color: #ffffff;">
                                                <div style="background: #16a34a; padding: 20px 24px; text-align: center; color: #ffffff;">
                                                    <h2 style="margin: 0; font-size: 20px;">Your SmartFarm Order Has Been Accepted</h2>
                                                    <p style="color: #dcfce7; margin: 4px 0 0 0; font-size: 13px;">Order #${order.order_id} • Order Status: <strong>Accepted</strong> • Payment Status: <strong>Pending</strong></p>
                                                </div>
                                                <div style="padding: 24px;">
                                                    <p style="margin-top: 0;">Dear <strong>${buyerName}</strong>,</p>
                                                    <p>Your order for <strong>${order.crop_name}</strong> has been accepted by farmer <strong>${farmerDisplayName}</strong>!</p>
                                                    <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 20px 0; border: 1px solid #bbf7d0;">
                                                        <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                                        <p style="margin: 4px 0;"><strong>Farmer Name:</strong> ${farmerDisplayName}</p>
                                                        <p style="margin: 4px 0;"><strong>Crop Name:</strong> ${order.crop_name}</p>
                                                        <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                                        <p style="margin: 4px 0;"><strong>Total Amount:</strong> ₹${payableAmount}</p>
                                                        <p style="margin: 4px 0;"><strong>Order Status:</strong> Accepted</p>
                                                        <p style="margin: 4px 0;"><strong>Payment Status:</strong> Pending</p>
                                                        <p style="margin: 4px 0;"><strong>Payment Method:</strong> UPI (Online QR Payment)</p>
                                                        <p style="margin: 4px 0;"><strong>Farmer UPI ID:</strong> ${farmerUpiId}</p>
                                                        <p style="margin: 4px 0;"><strong>Transaction Reference:</strong> ${paymentRef}</p>
                                                        <p style="margin: 4px 0;"><strong>Delivery Address:</strong> ${deliveryAddressText}</p>
                                                    </div>
                                                    <div style="text-align: center; margin: 25px 0;">
                                                        <p style="font-weight: bold; color: #0f172a; margin-bottom: 12px;">Log in to your SmartFarm account or scan the QR code below using Google Pay, PhonePe, Paytm, BHIM, or any UPI app:</p>
                                                        <img src="cid:${qrCid}" alt="Farmer UPI QR Code for Order #${order.order_id}" style="border: 2px solid #16a34a; border-radius: 8px; width: 220px; height: 220px;" />
                                                        <p style="color: #475569; font-size: 13px; margin-top: 8px;">UPI ID: <strong>${farmerUpiId}</strong> | Amount: <strong>₹${payableAmount}</strong></p>
                                                    </div>
                                                    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px; border-radius: 8px; font-size: 13px; color: #166534;">
                                                        <strong>UPI Payment Instructions:</strong>
                                                        <ol style="margin: 8px 0 0 18px; padding: 0;">
                                                            <li>Scan the QR code above using your UPI application or from your SmartFarm Buyer Dashboard.</li>
                                                            <li>Confirm the payee name (<strong>${farmerDisplayName}</strong>) and exact amount (<strong>₹${payableAmount}</strong>), then complete payment.</li>
                                                            <li>Submit your UPI Transaction ID / UTR in your SmartFarm Buyer Dashboard under <strong>My Orders</strong>.</li>
                                                            <li>Payment remains <strong>Pending / Awaiting Verification</strong> until confirmed.</li>
                                                        </ol>
                                                    </div>
                                                    <p style="margin: 20px 0 4px 0; color: #334155;">Regards,<br><strong>SmartFarm Team</strong></p>
                                                </div>
                                                <div style="background: #f8fafc; padding: 12px 24px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; text-align: center;">
                                                    SmartFarm Agricultural Marketplace • Automated Order Notification
                                                </div>
                                            </div>
                                        `,
                                        attachments: [
                                            {
                                                filename: `smartfarm-order-${order.order_id}-upi-qr.png`,
                                                content: qrBuffer,
                                                cid: qrCid,
                                                contentType: "image/png"
                                            }
                                        ]
                                    }
                                );
                            } catch (qrErr) {
                                console.error(`Error generating UPI QR email for buyer (user_id=${order.buyer_id}):`, qrErr.message);
                                emailStatus = { sent: false, recipient: buyerEmail, error: qrErr.message };
                            }
                        } else {
                            emailStatus = await deliverEmailSafely(
                                `Order accepted #${order.order_id} (COD) -> Buyer (user_id=${order.buyer_id})`,
                                {
                                    to: buyerEmail,
                                    subject: "Your SmartFarm Order Has Been Accepted",
                                    text: [
                                        `Dear ${buyerName},`,
                                        "",
                                        `Great news! Farmer ${farmerDisplayName} has accepted your order #${order.order_id} for ${order.crop_name}.`,
                                        `Order Status: Accepted`,
                                        `Payment Status: Pending`,
                                        `Order ID: #${order.order_id}`,
                                        `Farmer Name: ${farmerDisplayName}`,
                                        `Crop Name: ${order.crop_name}`,
                                        `Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                                        `Total Amount: ₹${payableAmount}`,
                                        `Delivery Address: ${deliveryAddressText}`,
                                        "",
                                        "Your Cash on Delivery order is proceeding to fulfillment.",
                                        "",
                                        "Regards,",
                                        "SmartFarm Team"
                                    ].join("\n"),
                                    html: `
                                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden; color: #1e293b; background-color: #ffffff;">
                                            <div style="background: #16a34a; padding: 20px 24px; color: #ffffff;">
                                                <h2 style="margin: 0; font-size: 20px;">Your SmartFarm Order Has Been Accepted</h2>
                                                <p style="color: #dcfce7; margin: 4px 0 0 0; font-size: 13px;">Order #${order.order_id} • Order Status: <strong>Accepted</strong> • Payment Status: <strong>Pending</strong></p>
                                            </div>
                                            <div style="padding: 24px;">
                                                <p style="margin-top: 0;">Dear <strong>${buyerName}</strong>,</p>
                                                <p>Great news! Farmer <strong>${farmerDisplayName}</strong> has accepted your order for <strong>${order.crop_name}</strong>.</p>
                                                <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 20px 0; border: 1px solid #bbf7d0;">
                                                    <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                                    <p style="margin: 4px 0;"><strong>Farmer Name:</strong> ${farmerDisplayName}</p>
                                                    <p style="margin: 4px 0;"><strong>Crop Name:</strong> ${order.crop_name}</p>
                                                    <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                                    <p style="margin: 4px 0;"><strong>Total Amount:</strong> ₹${payableAmount}</p>
                                                    <p style="margin: 4px 0;"><strong>Order Status:</strong> Accepted</p>
                                                    <p style="margin: 4px 0;"><strong>Payment Status:</strong> Pending</p>
                                                    <p style="margin: 4px 0;"><strong>Payment Method:</strong> Cash on Delivery</p>
                                                    <p style="margin: 4px 0;"><strong>Delivery Address:</strong> ${deliveryAddressText}</p>
                                                </div>
                                                <p style="color: #475569;">As you selected <strong>Cash on Delivery</strong>, your order is now proceeding to fulfillment. The farmer will prepare and deliver your items.</p>
                                                <p style="margin: 20px 0 4px 0; color: #334155;">Regards,<br><strong>SmartFarm Team</strong></p>
                                            </div>
                                            <div style="background: #f8fafc; padding: 12px 24px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; text-align: center;">
                                                SmartFarm Agricultural Marketplace • Automated Order Notification
                                            </div>
                                        </div>
                                    `
                                }
                            );
                        }
                    }

                    if (isUPI) {
                        notificationModel.createNotification(
                            order.buyer_id,
                            order.order_id,
                            "order_accepted",
                            "Order Accepted - Scan UPI QR Code to Pay",
                            `${farmerDisplayName} accepted your ${order.crop_name} order. Total: ₹${payableAmount}. Scan the QR code sent to your email or dashboard to complete payment.`,
                            () => {},
                            { skipEmail: true }
                        );
                    } else {
                        notificationModel.createNotification(
                            order.buyer_id,
                            order.order_id,
                            "order_accepted",
                            "Order Accepted (Cash on Delivery)",
                            `${farmerDisplayName} accepted your ${order.crop_name} order. Total amount ₹${payableAmount} will be collected in cash upon delivery. The order is now continuing automatically to fulfillment.`,
                            () => {},
                            { skipEmail: true }
                        );
                    }

                    return res.status(200).json({
                        success: true,
                        message: isUPI
                            ? "Order accepted. Farmer's UPI payment QR code has been sent to the buyer."
                            : "Order accepted. Processing Cash on Delivery order automatically.",
                        status: resultingStatus,
                        emailNotification: emailStatus
                    });
                });
            });
        }

        // REJECT
        if (newStatus === "rejected") {
            return orderModel.rejectOrder(orderId, actorFarmerId, (rejErr, result) => {
                if (rejErr) {
                    return res.status(500).json({ success: false, message: rejErr.message });
                }

                if (result?.notFound) {
                    return res.status(404).json({ success: false, message: "Order not found." });
                }

                if (result?.unauthorized) {
                    return res.status(403).json({ success: false, message: "You are not authorized to reject this order." });
                }

                if (result?.notPending) {
                    return res.status(409).json({
                        success: false,
                        message: `Only pending orders can be rejected. Current status is '${result.currentStatus}'.`
                    });
                }

                if (!result?.success) {
                    return res.status(400).json({ success: false, message: "Unable to reject order." });
                }

                // Email buyer on rejection (fetched dynamically via order.buyer_id from users table)
                userModel.findUserById(order.buyer_id, async (uErr, uRows) => {
                    let emailStatus = { sent: false, recipient: null, error: "Email not sent." };

                    if (uErr) {
                        console.error(`Error fetching buyer email for rejected order #${order.order_id}:`, uErr.message);
                        emailStatus = { sent: false, recipient: null, error: uErr.message };
                    } else {
                        const buyer = uRows?.[0];
                        const buyerEmail = buyer?.email || order.buyer_email || null;
                        const buyerName = buyer?.full_name || order.buyer_name || "Buyer";

                        if (!buyerEmail) {
                            console.warn(`Order #${order.order_id} rejected: Buyer user_id=${order.buyer_id} has no registered email.`);
                            emailStatus = { sent: false, recipient: null, error: "Buyer has no registered email address." };
                        } else {
                            emailStatus = await deliverEmailSafely(
                                `Order rejected #${order.order_id} -> Buyer (user_id=${order.buyer_id})`,
                                {
                                    to: buyerEmail,
                                    subject: "Your SmartFarm Order Has Been Rejected",
                                    text: [
                                        `Dear ${buyerName},`,
                                        "",
                                        `We are sorry to inform you that your order #${order.order_id} for ${order.crop_name} could not be fulfilled and has been rejected by farmer ${order.farmer_name || "Farmer"}.`,
                                        `Order Status: Rejected`,
                                        `Order ID: #${order.order_id}`,
                                        `Farmer Name: ${order.farmer_name || "Farmer"}`,
                                        `Crop Name: ${order.crop_name}`,
                                        `Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                                        `Total Amount: ₹${order.total_amount}`,
                                        "",
                                        "Please visit the SmartFarm Marketplace to explore other fresh crops from our verified farmers.",
                                        "",
                                        "Regards,",
                                        "SmartFarm Team"
                                    ].join("\n"),
                                    html: `
                                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden; color: #1e293b; background-color: #ffffff;">
                                            <div style="background: #15803d; padding: 20px 24px; color: #ffffff;">
                                                <h2 style="margin: 0; font-size: 20px;">Your SmartFarm Order Has Been Rejected</h2>
                                                <p style="color: #dcfce7; margin: 4px 0 0 0; font-size: 13px;">Order #${order.order_id} • Status: <strong>Rejected</strong></p>
                                            </div>
                                            <div style="padding: 24px;">
                                                <p style="margin-top: 0;">Dear <strong>${buyerName}</strong>,</p>
                                                <p>We are sorry to let you know that your order #${order.order_id} for <strong>${order.crop_name}</strong> could not be fulfilled at this time and was rejected by farmer <strong>${order.farmer_name || "Farmer"}</strong>.</p>
                                                <div style="background: #fef2f2; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #fecaca;">
                                                    <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                                    <p style="margin: 4px 0;"><strong>Farmer Name:</strong> ${order.farmer_name || "Farmer"}</p>
                                                    <p style="margin: 4px 0;"><strong>Crop Name:</strong> ${order.crop_name}</p>
                                                    <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                                    <p style="margin: 4px 0;"><strong>Total Amount:</strong> ₹${order.total_amount}</p>
                                                    <p style="margin: 4px 0;"><strong>Order Status:</strong> <span style="color: #dc2626; font-weight: bold;">Rejected</span></p>
                                                </div>
                                                <p style="color: #475569;">You are welcome to explore other fresh crops and verified farmers available on the SmartFarm Marketplace.</p>
                                                <p style="margin: 20px 0 4px 0; color: #334155;">Regards,<br><strong>SmartFarm Team</strong></p>
                                            </div>
                                            <div style="background: #f8fafc; padding: 12px 24px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; text-align: center;">
                                                SmartFarm Agricultural Marketplace • Automated Order Notification
                                            </div>
                                        </div>
                                    `
                                }
                            );
                        }
                    }

                    notificationModel.createNotification(
                        order.buyer_id,
                        order.order_id,
                        "order_rejected",
                        "Order Rejected",
                        `${order.farmer_name || "The farmer"} rejected your ${order.crop_name || "crop"} order.`,
                        () => {},
                        { skipEmail: true }
                    );

                    return res.status(200).json({
                        success: true,
                        message: "Order rejected.",
                        status: "rejected",
                        emailNotification: emailStatus
                    });
                });
            });
        }

        // OUT FOR DELIVERY
        if (newStatus === "out_for_delivery") {
            return orderModel.markOutForDelivery(orderId, actorFarmerId, (outErr, result) => {
                if (outErr) {
                    return res.status(500).json({ success: false, message: outErr.message });
                }

                if (result?.notAllowed || !result?.success) {
                    return res.status(400).json({
                        success: false,
                        message: "Order must be accepted (and UPI payment verified as PAID) before marking out for delivery."
                    });
                }

                // Email buyer
                userModel.findUserById(order.buyer_id, (uErr, uRows) => {
                    if (!uErr && uRows && uRows[0]?.email) {
                        emailService.sendEmail({
                            to: uRows[0].email,
                            subject: `SmartFarm: Order #${order.order_id} is Out for Delivery!`,
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                                    <h2 style="color: #2563eb; margin: 0 0 16px 0;">🚚 Order Out for Delivery</h2>
                                    <p>Dear ${uRows[0].full_name || "Buyer"},</p>
                                    <p>Your order #${order.order_id} for <strong>${order.crop_name}</strong> is on its way to your delivery address!</p>
                                    <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0;">
                                        <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                        <p style="margin: 4px 0;"><strong>Order Status:</strong> out_for_delivery</p>
                                        <p style="margin: 4px 0;"><strong>Delivery Address:</strong> ${order.delivery_address || "Registered Address"}</p>
                                        <p style="margin: 4px 0;"><strong>Payment Status:</strong> ${order.payment_method === "UPI" ? "Paid Online (UPI)" : "Cash on Delivery (₹" + order.total_amount + " payable upon arrival)"}</p>
                                    </div>
                                    <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                                    <p style="color: #94a3b8; font-size: 12px; text-align: center;">SmartFarm Agricultural Marketplace</p>
                                </div>
                            `
                        }).catch(e => console.error("Out for delivery email error:", e.message));
                    }
                });

                notificationModel.createNotification(
                    order.buyer_id,
                    order.order_id,
                    "order_out_for_delivery",
                    "Order Out for Delivery",
                    `Your ${order.crop_name} order is now out for delivery to ${order.delivery_address || "your address"}.`,
                    () => {},
                    { skipEmail: true }
                );

                return res.status(200).json({
                    success: true,
                    message: "Order is now out for delivery.",
                    status: "out_for_delivery"
                });
            });
        }

        // COMPLETE
        if (newStatus === "completed") {
            return orderModel.completeOrder(orderId, actorFarmerId, (compErr, result) => {
                if (compErr) {
                    return res.status(500).json({ success: false, message: compErr.message });
                }

                if (result?.notFound) {
                    return res.status(404).json({ success: false, message: "Order not found." });
                }

                if (result?.unauthorized) {
                    return res.status(403).json({ success: false, message: "You are not authorized to complete this order." });
                }

                if (result?.notAccepted) {
                    return res.status(409).json({
                        success: false,
                        message: `Order cannot be completed from current status '${result.currentStatus}'.`
                    });
                }

                if (result?.paymentNotVerified) {
                    return res.status(409).json({
                        success: false,
                        message: `UPI payment must be verified (PAID) before completing this order. Current payment status: ${result.paymentStatus || "PENDING"}.`
                    });
                }

                if (!result?.success) {
                    return res.status(400).json({ success: false, message: "Unable to complete order." });
                }

                // Email buyer on completion
                userModel.findUserById(order.buyer_id, (uErr, uRows) => {
                    if (!uErr && uRows && uRows[0]?.email) {
                        emailService.sendEmail({
                            to: uRows[0].email,
                            subject: `SmartFarm: Order #${order.order_id} Delivered Successfully`,
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                                    <h2 style="color: #16a34a; margin: 0 0 16px 0;">✓ Order Delivered & Completed</h2>
                                    <p>Dear ${uRows[0].full_name || "Buyer"},</p>
                                    <p>Your order #${order.order_id} for <strong>${order.crop_name}</strong> has been delivered by farmer <strong>${order.farmer_name || "the farmer"}</strong>.</p>
                                    <p>We hope you enjoy your fresh farm produce! Please take a moment to rate and review your purchase in your Buyer Dashboard.</p>
                                    <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                                    <p style="color: #94a3b8; font-size: 12px; text-align: center;">SmartFarm Agricultural Marketplace</p>
                                </div>
                            `
                        }).catch(e => console.error("Completion email error:", e.message));
                    }
                });

                notificationModel.createNotification(
                    order.buyer_id,
                    order.order_id,
                    "order_completed",
                    "Order Completed",
                    `Your ${order.crop_name || "crop"} order has been delivered and completed. You can now rate and review your purchase.`,
                    () => {},
                    { skipEmail: true }
                );

                return res.status(200).json({
                    success: true,
                    message: "Order completed successfully.",
                    status: "completed"
                });
            });
        }

        // Normal status update fallback
        const sql = `UPDATE orders SET status = ? WHERE order_id = ?`;
        db.query(sql, [newStatus, orderId], (updErr) => {
            if (updErr) return res.status(500).json({ success: false, message: updErr.message });
            return res.status(200).json({ success: true, message: "Order status updated.", status: newStatus });
        });
    });
};

// ==========================================
// SUBMIT UPI PAYMENT REFERENCE (Buyer)
// Moves payment_status to AWAITING_VERIFICATION (never directly PAID)
// ==========================================

exports.verifyUpiPayment = (req, res) => {
    const orderId = req.params.id;
    const buyerId = req.user.user_id;
    const { transaction_id } = req.body || {};

    const submittedTxn = String(transaction_id || "").trim();
    if (!submittedTxn || !/^[A-Za-z0-9._-]{6,60}$/.test(submittedTxn)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid UPI Transaction Reference / UTR (6 to 60 alphanumeric characters) after completing payment."
        });
    }

    orderModel.getOrderById(orderId, (getError, orders) => {
        if (getError) {
            return res.status(500).json({ success: false, message: getError.message });
        }

        if (!orders || orders.length === 0) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        const order = orders[0];

        if (Number(order.buyer_id) !== Number(buyerId)) {
            return res.status(403).json({ success: false, message: "You are not authorized to submit payment for this order." });
        }

        if (String(order.payment_method || "").toUpperCase() !== "UPI") {
            return res.status(400).json({ success: false, message: "This order is not configured for UPI payment." });
        }

        if (!["accepted", "awaiting_payment"].includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: `Payment confirmation can only be submitted after the farmer accepts the order (current status: '${order.status}').`
            });
        }

        orderModel.submitUpiReference(orderId, buyerId, submittedTxn, (payErr, result) => {
            if (payErr) {
                return res.status(500).json({ success: false, message: payErr.message });
            }

            if (result?.notFound) {
                return res.status(404).json({ success: false, message: "Order not found." });
            }
            if (result?.unauthorized) {
                return res.status(403).json({ success: false, message: "You are not authorized to pay for this order." });
            }
            if (result?.notUpiOrder) {
                return res.status(400).json({ success: false, message: "This order is not configured for UPI payment." });
            }
            if (result?.invalidOrderStatus) {
                return res.status(400).json({
                    success: false,
                    message: `Order cannot accept payment in current status: '${result.currentStatus}'.`
                });
            }
            if (result?.alreadyPaid) {
                return res.status(409).json({
                    success: false,
                    message: "This order has already been verified as PAID."
                });
            }
            if (result?.alreadySubmitted) {
                return res.status(409).json({
                    success: false,
                    message: "A payment confirmation has already been submitted and is awaiting verification."
                });
            }
            if (result?.duplicateTransactionId) {
                return res.status(409).json({
                    success: false,
                    message: "This UPI Transaction Reference / UTR is already associated with another order."
                });
            }

            // Email Farmer to verify the submitted transaction reference
            if (order.farmer_email) {
                emailService.sendEmail({
                    to: order.farmer_email,
                    subject: `SmartFarm: UPI Payment Reference Submitted for Order #${order.order_id} - Verification Required`,
                    text: [
                        `Dear ${order.farmer_name || "Farmer"},`,
                        "",
                        `Buyer ${order.buyer_name || "Buyer"} submitted a UPI payment confirmation for Order #${order.order_id}.`,
                        `Crop: ${order.crop_name}`,
                        `Quantity: ${order.quantity} ${order.unit || "Kg"}`,
                        `Expected Amount: ₹${order.total_amount}`,
                        `Submitted UPI Transaction Reference / UTR: ${submittedTxn}`,
                        `Payment Status: AWAITING_VERIFICATION`,
                        "",
                        "Please verify this credit in your UPI app or bank statement, then open your SmartFarm Farmer Dashboard to mark the payment as Verified (PAID) or Failed."
                    ].join("\n"),
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                            <div style="border-bottom: 2px solid #f59e0b; padding-bottom: 12px; margin-bottom: 16px;">
                                <h2 style="color: #b45309; margin: 0;">UPI Payment Awaiting Verification</h2>
                                <p style="color: #64748b; margin: 4px 0 0 0;">Order #${order.order_id}</p>
                            </div>
                            <p>Dear <strong>${order.farmer_name || "Farmer"}</strong>,</p>
                            <p>Buyer <strong>${order.buyer_name || "Buyer"}</strong> has submitted a UPI payment reference for Order #${order.order_id}.</p>
                            <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #e2e8f0;">
                                <p style="margin: 4px 0;"><strong>Crop:</strong> ${order.crop_name}</p>
                                <p style="margin: 4px 0;"><strong>Quantity:</strong> ${order.quantity} ${order.unit || "Kg"}</p>
                                <p style="margin: 4px 0;"><strong>Expected Amount:</strong> ₹${order.total_amount}</p>
                                <p style="margin: 4px 0;"><strong>Submitted UTR / Transaction Ref:</strong> ${submittedTxn}</p>
                                <p style="margin: 4px 0;"><strong>Payment Status:</strong> AWAITING_VERIFICATION</p>
                            </div>
                            <p style="color: #92400e; font-weight: 600;">Please verify that ₹${order.total_amount} has been credited to your UPI account (${order.farmer_upi_id || "your UPI ID"}) and confirm payment in your SmartFarm Farmer Dashboard before dispatching.</p>
                            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                            <p style="color: #94a3b8; font-size: 12px; text-align: center;">SmartFarm Agricultural Marketplace</p>
                        </div>
                    `
                }).catch(e => console.error("Payment verification request email to farmer error:", e.message));
            }

            notificationModel.createNotification(
                order.farmer_id,
                order.order_id,
                "payment_submitted",
                "UPI Payment Submitted - Verification Required",
                `Buyer ${order.buyer_name || "A buyer"} submitted UPI Ref ${submittedTxn} for ₹${order.total_amount} (Order #${order.order_id}). Please verify receipt in your Farmer Dashboard.`,
                () => {},
                { skipEmail: true }
            );

            return res.status(200).json({
                success: true,
                message: "UPI payment confirmation submitted. Payment is now awaiting verification.",
                order_id: order.order_id,
                status: order.status,
                payment_status: "AWAITING_VERIFICATION",
                transaction_id: submittedTxn
            });
        });
    });
};

// ==========================================
// VERIFY / REJECT UPI PAYMENT (Farmer or Admin only)
// Transitions AWAITING_VERIFICATION -> PAID or FAILED
// ==========================================

exports.verifyOrderPayment = (req, res) => {
    const orderId = req.params.id;
    const verifierId = req.user.user_id;
    const { action, payment_status } = req.body || {};

    let targetStatus = "";
    const normalizedAction = String(action || "").trim().toLowerCase();
    const normalizedPayStatus = String(payment_status || "").trim().toUpperCase();

    if (normalizedAction === "verify" || normalizedAction === "approve" || normalizedPayStatus === "PAID") {
        targetStatus = "PAID";
    } else if (normalizedAction === "reject" || normalizedAction === "fail" || normalizedPayStatus === "FAILED") {
        targetStatus = "FAILED";
    } else {
        return res.status(400).json({
            success: false,
            message: "Specify action ('verify' or 'reject') or payment_status ('PAID' or 'FAILED')."
        });
    }

    orderModel.getOrderById(orderId, (getError, orders) => {
        if (getError) {
            return res.status(500).json({ success: false, message: getError.message });
        }

        if (!orders || orders.length === 0) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        const order = orders[0];
        if (req.user.role !== "admin" && Number(order.farmer_id) !== Number(verifierId)) {
            return res.status(403).json({
                success: false,
                message: "Only the order's farmer or an admin can verify UPI payment."
            });
        }

        orderModel.verifyUpiPaymentStatus(orderId, verifierId, targetStatus, (verErr, result) => {
            if (verErr) {
                return res.status(500).json({ success: false, message: verErr.message });
            }

            if (result?.notFound) {
                return res.status(404).json({ success: false, message: "Order not found." });
            }
            if (result?.notUpiOrder) {
                return res.status(400).json({ success: false, message: "Only UPI orders support UPI payment verification." });
            }
            if (result?.invalidOrderStatus) {
                return res.status(400).json({ success: false, message: `Order is in invalid status '${result.currentStatus}'.` });
            }
            if (result?.alreadyPaid) {
                return res.status(409).json({ success: false, message: "Payment has already been verified as PAID." });
            }
            if (result?.notAwaitingVerification) {
                return res.status(400).json({
                    success: false,
                    message: `Payment cannot be verified from current state '${result.currentPaymentStatus}'. Buyer must submit a transaction reference first.`
                });
            }

            const isPaid = targetStatus === "PAID";

            if (order.buyer_email) {
                emailService.sendEmail({
                    to: order.buyer_email,
                    subject: isPaid
                        ? `SmartFarm: Payment Verified (PAID) for Order #${order.order_id}`
                        : `SmartFarm: Payment Verification Failed for Order #${order.order_id}`,
                    text: [
                        `Dear ${order.buyer_name || "Buyer"},`,
                        "",
                        isPaid
                            ? `Your UPI payment of ₹${order.total_amount} for Order #${order.order_id} (${order.crop_name}) has been verified and marked as PAID.`
                            : `Your UPI payment confirmation (Ref: ${result.transaction_id || order.transaction_id || "N/A"}) for Order #${order.order_id} could not be verified and was marked FAILED.`,
                        `Order Status: ${order.status}`,
                        `Payment Status: ${targetStatus}`,
                        `Transaction Reference: ${result.transaction_id || order.transaction_id || "N/A"}`,
                        "",
                        isPaid
                            ? "The farmer can now dispatch your produce for delivery."
                            : "Please check your UPI transaction history and submit a valid UPI Transaction Reference / UTR in your Buyer Dashboard."
                    ].join("\n"),
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                            <div style="border-bottom: 2px solid ${isPaid ? "#16a34a" : "#dc2626"}; padding-bottom: 12px; margin-bottom: 16px;">
                                <h2 style="color: ${isPaid ? "#16a34a" : "#dc2626"}; margin: 0;">${isPaid ? "✓ Payment Verified (PAID)" : "✕ Payment Verification Failed"}</h2>
                                <p style="color: #64748b; margin: 4px 0 0 0;">Order #${order.order_id}</p>
                            </div>
                            <p>Dear <strong>${order.buyer_name || "Buyer"}</strong>,</p>
                            <p>${isPaid
                                ? `Your UPI payment for Order #${order.order_id} (<strong>${order.crop_name}</strong>) has been verified.`
                                : `The UPI payment reference submitted for Order #${order.order_id} (<strong>${order.crop_name}</strong>) could not be verified.`}</p>
                            <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0; border: 1px solid #e2e8f0;">
                                <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.order_id}</p>
                                <p style="margin: 4px 0;"><strong>Order Status:</strong> ${order.status}</p>
                                <p style="margin: 4px 0;"><strong>Payment Status:</strong> ${targetStatus}</p>
                                <p style="margin: 4px 0;"><strong>Amount:</strong> ₹${order.total_amount}</p>
                                <p style="margin: 4px 0;"><strong>Transaction Reference:</strong> ${result.transaction_id || order.transaction_id || "N/A"}</p>
                            </div>
                            <p style="color: ${isPaid ? "#166534" : "#991b1b"}; font-weight: 600;">${isPaid
                                ? "The farmer will prepare and dispatch your order shortly."
                                : "Please verify your UPI app transaction details and resubmit a valid UTR in your SmartFarm Buyer Dashboard."}</p>
                            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                            <p style="color: #94a3b8; font-size: 12px; text-align: center;">SmartFarm Agricultural Marketplace</p>
                        </div>
                    `
                }).catch(e => console.error("Buyer payment status email error:", e.message));
            }

            notificationModel.createNotification(
                order.buyer_id,
                order.order_id,
                isPaid ? "payment_verified" : "payment_failed",
                isPaid ? "UPI Payment Verified (PAID)" : "UPI Payment Verification Failed",
                isPaid
                    ? `Your UPI payment of ₹${order.total_amount} for Order #${order.order_id} has been verified.`
                    : `Your UPI payment reference (${result.transaction_id || order.transaction_id || "N/A"}) for Order #${order.order_id} could not be verified. Please resubmit a valid UTR.`,
                () => {},
                { skipEmail: true }
            );

            return res.status(200).json({
                success: true,
                message: isPaid ? "UPI payment verified and marked as PAID." : "UPI payment marked as FAILED.",
                order_id: order.order_id,
                status: order.status,
                payment_status: targetStatus,
                transaction_id: result.transaction_id || order.transaction_id || null
            });
        });
    });
};

// ==========================================
// CANCEL ORDER (Buyer)
// ==========================================

exports.cancelOrder = (req, res) => {
    const orderId = req.params.id;
    const buyerId = req.user.user_id;

    orderModel.cancelOrderByBuyer(orderId, buyerId, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: err.message });
        if (result?.notFound) return res.status(404).json({ success: false, message: "Order not found." });
        if (result?.unauthorized) return res.status(403).json({ success: false, message: "You cannot cancel this order." });
        if (result?.notPending) return res.status(409).json({ success: false, message: `Only pending orders can be cancelled. Current status is '${result.currentStatus}'.` });

        return res.status(200).json({ success: true, message: "Order cancelled successfully.", status: "cancelled" });
    });
};
