import { useEffect, useState } from "react";

import API from "../services/api";

import { useToast } from "./ToastProvider";

import "../styles/farmerOrders.css";


// ==========================================
// FARMER ORDERS COMPONENT
// ==========================================

function FarmerOrders() {

    // ==========================================
    // TOAST NOTIFICATIONS
    // ==========================================

    const {
        success,
        error: errorToast
    } = useToast();


    // ==========================================
    // STATE
    // ==========================================

    const [orders, setOrders] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [updatingId, setUpdatingId] =
        useState(null);


    // ==========================================
    // GET FARMER ORDERS
    // ==========================================

    const fetchOrders = async () => {

        try {

            const token =
                localStorage.getItem("token");


            const response = await API.get(

                "/orders/farmer",

                {
                    headers: {

                        Authorization:
                            `Bearer ${token}`

                    }
                }

            );


            setOrders(
                response.data.data || []
            );

        }

        catch (error) {

            console.error(

                "Farmer Orders Error:",

                error.response?.data ||
                error.message

            );


            // ==================================
            // ERROR TOAST
            // ==================================

            errorToast(

                error.response?.data?.message ||

                "Unable to load farmer orders."

            );

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD ORDERS
    // ==========================================

    useEffect(() => {

        fetchOrders();

    }, []);


    // ==========================================
    // UPDATE ORDER STATUS
    // ==========================================

    const updateOrderStatus = async (

        orderId,

        status

    ) => {

        try {

            setUpdatingId(orderId);


            const token =
                localStorage.getItem("token");


            const response =
                await API.put(

                    `/orders/${orderId}/status`,

                    {
                        status: status
                    },

                    {
                        headers: {

                            Authorization:
                                `Bearer ${token}`

                        }
                    }

                );


            // ==================================
            // UPDATE UI IMMEDIATELY
            // ==================================

            if (response.data.success) {

                await fetchOrders();

                // ==================================
                // SUCCESS TOAST
                // ==================================

                if (status === "accepted") {

                    success(
                        "Order accepted successfully!"
                    );

                }

                else if (status === "rejected") {

                    success(
                        "Order rejected successfully."
                    );

                }

                else if (status === "completed") {

                    success(
                        "Order completed successfully!"
                    );

                }

                else {

                    success(
                        "Order status updated successfully!"
                    );

                }

            }

            else {

                errorToast(

                    response.data?.message ||

                    "Unable to update order."

                );

            }

        }

        catch (error) {

            console.error(

                "Update Order Error:",

                error.response?.data ||
                error.message

            );


            // ==================================
            // ERROR TOAST
            // ==================================

            errorToast(

                error.response?.data?.message ||

                "Unable to update order."

            );

        }

        finally {

            setUpdatingId(null);

        }

    };


    // ==========================================
    // VERIFY OR REJECT UPI PAYMENT
    // ==========================================

    const verifyPaymentStatus = async (orderId, action) => {
        try {
            setUpdatingId(orderId);
            const token = localStorage.getItem("token");
            const response = await API.put(
                `/orders/${orderId}/payment-verify`,
                { action },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data?.success) {
                success(
                    action === "verify"
                        ? "UPI payment verified (PAID)! You may now dispatch the order."
                        : "UPI payment marked as FAILED. Buyer has been notified."
                );
                await fetchOrders();
            } else {
                errorToast(response.data?.message || "Unable to verify payment.");
            }
        } catch (error) {
            console.error("Verify Payment Error:", error.response?.data || error.message);
            errorToast(error.response?.data?.message || "Unable to verify payment.");
        } finally {
            setUpdatingId(null);
        }
    };


    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {

            return "-";

        }


        return new Date(date)

            .toLocaleDateString(

                "en-IN",

                {

                    day: "2-digit",

                    month: "short",

                    year: "numeric"

                }

            );

    };


    // ==========================================
    // STATUS TEXT
    // ==========================================

    const getStatusText = (status) => {
        if (!status) {
            return "Pending";
        }
        switch (status) {
            case "awaiting_payment":
                return "Awaiting Payment";
            case "paid":
                return "Paid - Ready to Deliver";
            case "out_for_delivery":
                return "Out for Delivery";
            case "completed":
                return "Delivered & Completed";
            default:
                return (
                    status.charAt(0).toUpperCase() +
                    status.slice(1)
                );
        }
    };


    // ==========================================
    // BUILD DELIVERY ADDRESS
    // ==========================================

    const getDeliveryAddress = (order) => {

        const parts = [

            order.delivery_address,

            order.delivery_village,

            order.delivery_taluka,

            order.delivery_district,

            order.delivery_state

        ].filter(Boolean);


        return parts.join(", ");

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <div className="farmer-orders-loading">

                <div className="loading-icon">

                    📦

                </div>


                <h3>

                    Loading buyer requests...

                </h3>


                <p>

                    Please wait while we
                    load your orders.

                </p>

            </div>

        );

    }


    // ==========================================
    // UI
    // ==========================================

    return (

        <section className="farmer-orders">


            {/* =================================
                HEADER
            ================================= */}

            <div className="farmer-orders-header">

                <div>

                    <p className="farmer-orders-label">

                        BUYER REQUESTS

                    </p>


                    <h2>

                        Orders From Buyers

                    </h2>


                    <p>

                        Manage orders received
                        for your crops.

                    </p>

                </div>


                <div className="farmer-order-count">

                    {orders.length}

                    {" "}

                    {

                        orders.length === 1

                            ? "Order"

                            : "Orders"

                    }

                </div>

            </div>


            {/* =================================
                NO ORDERS
            ================================= */}

            {orders.length === 0 ? (

                <div className="farmer-orders-empty">

                    <div>

                        📦

                    </div>


                    <h3>

                        No buyer requests yet

                    </h3>


                    <p>

                        Orders placed by buyers
                        will appear here.

                    </p>

                </div>

            ) : (

                <div className="farmer-order-list">


                    {/* =================================
                        ORDER LIST
                    ================================= */}

                    {orders.map((order) => (

                        <div

                            className="farmer-order-card"

                            key={order.order_id}

                        >


                            {/* =================================
                                TOP
                            ================================= */}

                            <div className="farmer-order-top">

                                <div>

                                    <span className="order-number">

                                        Order #{order.order_id}

                                    </span>


                                    <h3>

                                        {order.crop_name}

                                    </h3>

                                </div>


                                <span

                                    className={

                                        `farmer-order-status ${
                                            order.status ||
                                            "pending"
                                        }`

                                    }

                                >

                                    {getStatusText(

                                        order.status

                                    )}

                                </span>

                            </div>


                            {/* =================================
                                BUYER
                            ================================= */}

                            <div className="buyer-info">

                                <span>

                                    👤

                                </span>


                                <div>

                                    <small>

                                        Buyer

                                    </small>


                                    <strong>

                                        {

                                            order.buyer_name ||

                                            order.delivery_name ||

                                            "Buyer"

                                        }

                                    </strong>

                                </div>

                            </div>




                            {/* =================================
                                ORDER DETAILS
                            ================================= */}

                            <div className="farmer-order-details">


                                {/* QUANTITY */}

                                <div>

                                    <small>

                                        Quantity

                                    </small>


                                    <strong>

                                        {order.quantity}

                                        {" "}

                                        {

                                            order.unit ||

                                            "Kg"

                                        }

                                    </strong>

                                </div>


                                {/* PRICE */}

                                <div>

                                    <small>

                                        Price

                                    </small>


                                    <strong>

                                        ₹

                                        {

                                            order.price_per_unit

                                        }

                                        /

                                        {

                                            order.unit ||

                                            "Kg"

                                        }

                                    </strong>

                                </div>


                                {/* TOTAL */}

                                <div>

                                    <small>

                                        Total

                                    </small>


                                    <strong

                                        className="farmer-order-total"

                                    >

                                        ₹

                                        {

                                            order.total_amount

                                        }

                                    </strong>

                                </div>


                                {/* ORDER DATE */}

                                <div>

                                    <small>

                                        Ordered On

                                    </small>


                                    <strong>

                                        {

                                            formatDate(

                                                order.order_date

                                            )

                                        }

                                    </strong>

                                </div>

                            </div>




                            {/* =================================
                                DELIVERY ADDRESS
                            ================================= */}

                            <div className="farmer-delivery-section">


                                <div className="farmer-delivery-header">

                                    <div className="farmer-delivery-icon">

                                        📍

                                    </div>


                                    <div>

                                        <span>

                                            DELIVERY ADDRESS

                                        </span>

                                        <strong>

                                            {

                                                order.delivery_name ||

                                                order.buyer_name ||

                                                "Buyer"

                                            }

                                        </strong>

                                    </div>

                                </div>


                                {/* PHONE */}

                                {order.delivery_phone && (

                                    <div className="farmer-delivery-phone">

                                        <span>

                                            📞

                                        </span>

                                        <strong>

                                            {

                                                order.delivery_phone

                                            }

                                        </strong>

                                    </div>

                                )}


                                {/* ADDRESS */}

                                <div className="farmer-delivery-address">

                                    {getDeliveryAddress(order) ||

                                        "Delivery address not available."

                                    }

                                </div>


                                {/* PINCODE */}

                                {order.delivery_pincode && (

                                    <div className="farmer-delivery-pincode">

                                        <strong>

                                            Pincode:

                                        </strong>

                                        {" "}

                                        {

                                            order.delivery_pincode

                                        }

                                    </div>

                                )}


                                {/* INSTRUCTIONS */}

                                {order.delivery_instructions && (

                                    <div className="farmer-delivery-instructions">

                                        <span>

                                            📝

                                        </span>

                                        <div>

                                            <strong>

                                                Delivery Instructions

                                            </strong>

                                            <p>

                                                {

                                                    order.delivery_instructions

                                                }

                                            </p>

                                        </div>

                                    </div>

                                )}

                            </div>


                            {/* =================================
                                PAYMENT STATUS & VERIFICATION
                            ================================= */}

                            {(() => {
                                const payMethod = String(order.payment_method || "COD").toUpperCase();
                                const payStatus = String(order.payment_status || "PENDING").toUpperCase();
                                const isUpi = payMethod === "UPI";
                                const isPaid = payStatus === "PAID" || payStatus === "COMPLETED" || order.status === "paid";

                                return (
                                    <>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#f8fafc", borderRadius: "8px", margin: "12px 0", fontSize: "0.86rem", border: "1px solid #e2e8f0" }}>
                                            <div>
                                                <span style={{ color: "#64748b" }}>Payment: </span>
                                                <strong>{isUpi ? "💳 UPI (Dynamic QR)" : "💵 Cash on Delivery"}</strong>
                                                {order.transaction_id && <small style={{ display: "block", color: "#475569", fontSize: "0.75rem" }}>Buyer UTR / Ref: {order.transaction_id}</small>}
                                                {order.payment_reference && <small style={{ display: "block", color: "#64748b", fontSize: "0.75rem" }}>Order Ref: {order.payment_reference}</small>}
                                            </div>
                                            <span style={{
                                                padding: "4px 10px",
                                                borderRadius: "12px",
                                                fontSize: "0.76rem",
                                                fontWeight: "600",
                                                background: isPaid ? "#dcfce7" : payStatus === "AWAITING_VERIFICATION" ? "#dbeafe" : payStatus === "FAILED" ? "#fee2e2" : "#fef9c3",
                                                color: isPaid ? "#166534" : payStatus === "AWAITING_VERIFICATION" ? "#1e40af" : payStatus === "FAILED" ? "#991b1b" : "#854d0e"
                                            }}>
                                                {isUpi ? payStatus : (isPaid || order.status === "completed" ? "PAID (Cash)" : "COD Pending")}
                                            </span>
                                        </div>

                                        {isUpi && ["accepted", "awaiting_payment"].includes(order.status) && payStatus === "PENDING" && (
                                            <div style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: "14px", borderRadius: "8px", margin: "14px 0", color: "#92400e" }}>
                                                <strong style={{ display: "block", marginBottom: "4px" }}>⏳ Awaiting Buyer&apos;s UPI Payment</strong>
                                                <p style={{ margin: 0, fontSize: "0.84rem", lineHeight: "1.4" }}>
                                                    Your dynamic UPI payment QR code ({order.farmer_upi_id || "registered UPI ID"}) has been emailed to the buyer. Once the buyer completes payment and submits their UTR, you can verify it here before dispatching.
                                                </p>
                                            </div>
                                        )}

                                        {isUpi && payStatus === "AWAITING_VERIFICATION" && (
                                            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "14px", borderRadius: "8px", margin: "14px 0", color: "#1e3a8a" }}>
                                                <strong style={{ display: "block", marginBottom: "4px" }}>🔎 Payment Awaiting Your Verification</strong>
                                                <p style={{ margin: "0 0 10px 0", fontSize: "0.84rem", lineHeight: "1.4" }}>
                                                    Buyer submitted UTR / Transaction Reference <code>{order.transaction_id}</code> for <strong>₹{order.total_amount}</strong>. Please confirm this credit in your UPI app/bank statement:
                                                </p>
                                                <div className="farmer-order-actions">
                                                    <button
                                                        type="button"
                                                        className="accept-order-btn"
                                                        disabled={updatingId === order.order_id}
                                                        onClick={() => verifyPaymentStatus(order.order_id, "verify")}
                                                    >
                                                        {updatingId === order.order_id ? "Updating..." : "✓ Verify Payment (PAID)"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="reject-order-btn"
                                                        disabled={updatingId === order.order_id}
                                                        onClick={() => verifyPaymentStatus(order.order_id, "reject")}
                                                    >
                                                        {updatingId === order.order_id ? "Updating..." : "✕ Mark Failed"}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {isUpi && payStatus === "FAILED" && (
                                            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "12px", borderRadius: "8px", margin: "14px 0", color: "#991b1b", fontSize: "0.84rem" }}>
                                                <strong>✕ UPI Payment Verification Failed</strong> — Buyer has been notified to resubmit a valid transaction reference.
                                            </div>
                                        )}
                                    </>
                                );
                            })()}

                            {/* =================================
                                ACCEPT / REJECT
                            ================================= */}

                            {(!order.status || order.status === "pending") && (
                                <div className="farmer-order-actions">
                                    {/* ACCEPT */}
                                    <button
                                        className="accept-order-btn"
                                        disabled={updatingId === order.order_id}
                                        onClick={() =>
                                            updateOrderStatus(
                                                order.order_id,
                                                "accepted"
                                            )
                                        }
                                    >
                                        {updatingId === order.order_id
                                            ? "Updating..."
                                            : "✓ Accept Order"
                                        }
                                    </button>

                                    {/* REJECT */}
                                    <button
                                        className="reject-order-btn"
                                        disabled={updatingId === order.order_id}
                                        onClick={() =>
                                            updateOrderStatus(
                                                order.order_id,
                                                "rejected"
                                            )
                                        }
                                    >
                                        {updatingId === order.order_id
                                            ? "Updating..."
                                            : "✕ Reject Order"
                                        }
                                    </button>
                                </div>
                            )}

                            {/* =================================
                                DISPATCH / COMPLETE ORDER
                            ================================= */}

                            {((order.status === "accepted" && String(order.payment_method || "COD").toUpperCase() !== "UPI") ||
                              (String(order.payment_method || "").toUpperCase() === "UPI" &&
                               ["accepted", "paid"].includes(order.status) &&
                               (String(order.payment_status || "").toUpperCase() === "PAID" || order.status === "paid"))) && (
                                <div className="farmer-order-actions" style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                                    <button
                                        className="complete-order-btn"
                                        style={{ background: "#2563eb", flex: 1 }}
                                        disabled={updatingId === order.order_id}
                                        onClick={() =>
                                            updateOrderStatus(
                                                order.order_id,
                                                "out_for_delivery"
                                            )
                                        }
                                    >
                                        {updatingId === order.order_id
                                            ? "Updating..."
                                            : "🚚 Mark Out for Delivery"
                                        }
                                    </button>

                                    <button
                                        className="complete-order-btn"
                                        style={{ flex: 1 }}
                                        disabled={updatingId === order.order_id}
                                        onClick={() =>
                                            updateOrderStatus(
                                                order.order_id,
                                                "completed"
                                            )
                                        }
                                    >
                                        {updatingId === order.order_id
                                            ? "Updating..."
                                            : "✓ Mark Delivered"
                                        }
                                    </button>
                                </div>
                            )}

                            {order.status === "out_for_delivery" && (
                                <div className="farmer-order-actions" style={{ marginTop: "12px" }}>
                                    <button
                                        className="complete-order-btn"
                                        disabled={updatingId === order.order_id}
                                        onClick={() =>
                                            updateOrderStatus(
                                                order.order_id,
                                                "completed"
                                            )
                                        }
                                    >
                                        {updatingId === order.order_id
                                            ? "Updating..."
                                            : "✓ Confirm Delivery & Complete"
                                        }
                                    </button>
                                </div>
                            )}

                            {/* =================================
                                COMPLETED MESSAGE
                            ================================= */}

                            {order.status === "completed" && (
                                <div className="order-completed-message">
                                    ✓ Order Delivered & Completed
                                </div>
                            )}

                            {/* =================================
                                REJECTED MESSAGE
                            ================================= */}

                            {order.status === "rejected" && (
                                <div className="order-rejected-message">
                                    ✕ Order Rejected
                                </div>
                            )}

                            {/* =================================
                                CANCELLED MESSAGE
                            ================================= */}

                            {order.status === "cancelled" && (
                                <div className="order-rejected-message" style={{ background: "#f1f5f9", color: "#64748b", borderColor: "#cbd5e1" }}>
                                    ✕ Order Cancelled by Buyer
                                </div>
                            )}

                        </div>

                    ))}

                </div>

            )}

        </section>

    );

}


export default FarmerOrders;