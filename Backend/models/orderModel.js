const db = require("../config/db");
const { isValidUpiId, buildPaymentReference } = require("../utils/upiHelper");

// ==========================================
// ADD ORDER (does NOT change crop stock)
// ==========================================

exports.addOrder = (orderData, callback) => {
    const {
        buyer_id,
        farmer_id,
        crop_id,
        quantity,
        price_per_unit,
        total_amount,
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
        payment_status,
        transaction_id,
        payment_reference
    } = orderData;

    const sql = `
        INSERT INTO orders (
            buyer_id,
            farmer_id,
            crop_id,
            quantity,
            price_per_unit,
            total_amount,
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
            payment_status,
            transaction_id,
            payment_reference
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        buyer_id,
        farmer_id,
        crop_id,
        quantity,
        price_per_unit,
        total_amount,
        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode,
        delivery_instructions,
        payment_method || "COD",
        payment_status || "PENDING",
        transaction_id || null,
        payment_reference || null
    ];

    db.query(sql, values, callback);
};


// ==========================================
// GET BUYER ORDERS
// Includes current crop quantity for display
// ==========================================

exports.getBuyerOrders = (buyerId, callback) => {
    const sql = `
        SELECT
            o.order_id,
            o.quantity,
            o.price_per_unit,
            o.total_amount,
            o.status,
            o.payment_method,
            o.payment_status,
            o.transaction_id,
            o.payment_reference,
            o.payment_submitted_at,
            o.payment_verified_at,
            o.payment_verified_by,
            o.order_date,
            o.updated_at,

            o.delivery_name,
            o.delivery_phone,
            o.delivery_address,
            o.delivery_village,
            o.delivery_taluka,
            o.delivery_district,
            o.delivery_state,
            o.delivery_pincode,
            o.delivery_instructions,

            c.crop_id,
            c.crop_name,
            c.category,
            c.unit,
            c.image,
            c.quantity AS crop_quantity,

            u.user_id AS farmer_id,
            u.full_name AS farmer_name,
            u.phone AS farmer_phone,
            u.upi_id AS farmer_upi_id,
            u.village AS farmer_village

        FROM orders o
        INNER JOIN crops c
            ON o.crop_id = c.crop_id
        INNER JOIN users u
            ON o.farmer_id = u.user_id
        WHERE o.buyer_id = ?
        ORDER BY o.order_date DESC
    `;

    db.query(sql, [buyerId], callback);
};


// ==========================================
// GET FARMER ORDERS
// Includes current crop quantity for display
// ==========================================

exports.getFarmerOrders = (farmerId, callback) => {
    const sql = `
        SELECT
            o.order_id,
            o.quantity,
            o.price_per_unit,
            o.total_amount,
            o.status,
            o.payment_method,
            o.payment_status,
            o.transaction_id,
            o.payment_reference,
            o.payment_submitted_at,
            o.payment_verified_at,
            o.payment_verified_by,
            o.order_date,
            o.updated_at,

            c.crop_id,
            c.crop_name,
            c.category,
            c.unit,
            c.quantity AS crop_quantity,

            u.user_id AS buyer_id,
            u.full_name AS buyer_name,
            u.email AS buyer_email,
            u.phone AS buyer_phone,

            farmer.upi_id AS farmer_upi_id,

            o.delivery_name,
            o.delivery_phone,
            o.delivery_address,
            o.delivery_village,
            o.delivery_taluka,
            o.delivery_district,
            o.delivery_state,
            o.delivery_pincode,
            o.delivery_instructions

        FROM orders o
        INNER JOIN crops c
            ON o.crop_id = c.crop_id
        INNER JOIN users u
            ON o.buyer_id = u.user_id
        INNER JOIN users farmer
            ON o.farmer_id = farmer.user_id
        WHERE o.farmer_id = ?
        ORDER BY o.order_date DESC
    `;

    db.query(sql, [farmerId], callback);
};


// ==========================================
// GET ORDER BY ID
// ==========================================

exports.getOrderById = (orderId, callback) => {
    const sql = `
        SELECT
            o.order_id,
            o.buyer_id,
            o.farmer_id,
            o.crop_id,
            o.quantity,
            o.price_per_unit,
            o.total_amount,
            o.status,
            o.payment_method,
            o.payment_status,
            o.transaction_id,
            o.payment_reference,
            o.payment_submitted_at,
            o.payment_verified_at,
            o.payment_verified_by,
            o.order_date,
            o.updated_at,

            o.delivery_name,
            o.delivery_phone,
            o.delivery_address,
            o.delivery_village,
            o.delivery_taluka,
            o.delivery_district,
            o.delivery_state,
            o.delivery_pincode,
            o.delivery_instructions,

            c.crop_name,
            c.category,
            c.unit,
            c.image,
            c.quantity AS crop_quantity,

            buyer.full_name AS buyer_name,
            buyer.email AS buyer_email,
            buyer.phone AS buyer_phone,

            farmer.full_name AS farmer_name,
            farmer.email AS farmer_email,
            farmer.phone AS farmer_phone,
            farmer.upi_id AS farmer_upi_id

        FROM orders o
        INNER JOIN crops c
            ON o.crop_id = c.crop_id
        INNER JOIN users buyer
            ON o.buyer_id = buyer.user_id
        INNER JOIN users farmer
            ON o.farmer_id = farmer.user_id
        WHERE o.order_id = ?
    `;

    db.query(sql, [orderId], callback);
};


// ==========================================
// CANCEL ORDER BY BUYER
// Transaction ensures cancel only if pending
// ==========================================

exports.cancelOrderByBuyer = (orderId, buyerId, callback) => {
    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectSql = `
                SELECT order_id, buyer_id, farmer_id, crop_id, quantity, status
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectSql, [orderId], (selErr, rows) => {
                if (selErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selErr);
                    });
                }

                if (!rows || rows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = rows[0];

                if (order.buyer_id !== buyerId) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { unauthorized: true });
                    });
                }

                if (order.status !== "pending") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notPending: true, currentStatus: order.status });
                    });
                }

                const updateSql = `
                    UPDATE orders
                    SET status = 'cancelled'
                    WHERE order_id = ?
                `;

                connection.query(updateSql, [orderId], (updErr) => {
                    if (updErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(updErr);
                        });
                    }

                    connection.commit((commitErr) => {
                        if (commitErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(commitErr);
                            });
                        }

                        connection.release();
                        callback(null, {
                            success: true,
                            orderId,
                            farmerId: order.farmer_id,
                            cropId: order.crop_id,
                            quantity: order.quantity
                        });
                    });
                });
            });
        });
    });
};


// ==========================================
// ACCEPT ORDER (Atomic transaction)
// Deducts crop stock; marks order accepted
// ==========================================

exports.acceptOrderWithStock = (orderId, farmerId, callback) => {
    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectOrderSql = `
                SELECT order_id, buyer_id, farmer_id, crop_id, quantity, total_amount, status, payment_method, payment_reference
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectOrderSql, [orderId], (selOrdErr, ordRows) => {
                if (selOrdErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selOrdErr);
                    });
                }

                if (!ordRows || ordRows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = ordRows[0];

                if (order.farmer_id !== farmerId) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { unauthorized: true });
                    });
                }

                if (order.status !== "pending") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notPending: true, currentStatus: order.status });
                    });
                }

                const isUPI = String(order.payment_method || "").toUpperCase() === "UPI";

                const selectFarmerSql = `
                    SELECT user_id, full_name, phone, upi_id
                    FROM users
                    WHERE user_id = ?
                    LIMIT 1
                `;

                connection.query(selectFarmerSql, [order.farmer_id], (farmerErr, farmerRows) => {
                    if (farmerErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(farmerErr);
                        });
                    }

                    const farmerRow = farmerRows?.[0] || {};
                    if (isUPI && !isValidUpiId(farmerRow.upi_id)) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(null, {
                                missingFarmerUpiId: true,
                                farmerPhone: farmerRow.phone || null
                            });
                        });
                    }

                    const selectCropSql = `
                        SELECT crop_id, quantity, status
                        FROM crops
                        WHERE crop_id = ?
                        FOR UPDATE
                    `;

                    connection.query(selectCropSql, [order.crop_id], (selCropErr, cropRows) => {
                        if (selCropErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(selCropErr);
                            });
                        }

                        if (!cropRows || cropRows.length === 0) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(null, { cropNotFound: true });
                            });
                        }

                        const crop = cropRows[0];
                        const currentStock = parseFloat(crop.quantity);
                        const requestedQty = parseFloat(order.quantity);

                        if (currentStock < requestedQty) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(null, {
                                    insufficientStock: true,
                                    availableStock: currentStock,
                                    requestedQuantity: requestedQty
                                });
                            });
                        }

                        const newStock = Math.max(0, currentStock - requestedQty);
                        const newCropStatus = newStock === 0 ? "sold" : crop.status;

                        const updateCropSql = `
                            UPDATE crops
                            SET quantity = ?, status = ?
                            WHERE crop_id = ?
                        `;

                        connection.query(updateCropSql, [newStock, newCropStatus, order.crop_id], (updCropErr) => {
                            if (updCropErr) {
                                return connection.rollback(() => {
                                    connection.release();
                                    callback(updCropErr);
                                });
                            }

                            const paymentRef = order.payment_reference || (isUPI ? buildPaymentReference(orderId) : null);

                            const updateOrderSql = `
                                UPDATE orders
                                SET status = 'accepted',
                                    payment_reference = COALESCE(payment_reference, ?)
                                WHERE order_id = ?
                            `;

                            connection.query(updateOrderSql, [paymentRef, orderId], (updOrdErr) => {
                                if (updOrdErr) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        callback(updOrdErr);
                                    });
                                }

                                connection.commit((commitErr) => {
                                    if (commitErr) {
                                        return connection.rollback(() => {
                                            connection.release();
                                            callback(commitErr);
                                        });
                                    }

                                    connection.release();
                                    callback(null, {
                                        success: true,
                                        orderId,
                                        buyerId: order.buyer_id,
                                        cropId: order.crop_id,
                                        remainingStock: newStock,
                                        status: "accepted",
                                        paymentReference: paymentRef,
                                        farmerUpiId: farmerRow.upi_id || null,
                                        farmerPhone: farmerRow.phone || null,
                                        farmerName: farmerRow.full_name || null
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    });
};


// ==========================================
// REJECT ORDER
// ==========================================

exports.rejectOrder = (orderId, farmerId, callback) => {
    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectSql = `
                SELECT order_id, buyer_id, farmer_id, status
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectSql, [orderId], (selErr, rows) => {
                if (selErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selErr);
                    });
                }

                if (!rows || rows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = rows[0];

                if (order.farmer_id !== farmerId) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { unauthorized: true });
                    });
                }

                if (order.status !== "pending") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notPending: true, currentStatus: order.status });
                    });
                }

                const updateSql = `
                    UPDATE orders
                    SET status = 'rejected'
                    WHERE order_id = ?
                `;

                connection.query(updateSql, [orderId], (updErr) => {
                    if (updErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(updErr);
                        });
                    }

                    connection.commit((commitErr) => {
                        if (commitErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(commitErr);
                            });
                        }

                        connection.release();
                        callback(null, {
                            success: true,
                            orderId,
                            buyerId: order.buyer_id
                        });
                    });
                });
            });
        });
    });
};


// ==========================================
// COMPLETE ORDER
// ==========================================

exports.completeOrder = (orderId, farmerId, callback) => {
    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectSql = `
                SELECT order_id, buyer_id, farmer_id, status, payment_method, payment_status
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectSql, [orderId], (selErr, rows) => {
                if (selErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selErr);
                    });
                }

                if (!rows || rows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = rows[0];

                if (order.farmer_id !== farmerId) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { unauthorized: true });
                    });
                }

                if (!["accepted", "paid", "out_for_delivery"].includes(order.status)) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notAccepted: true, currentStatus: order.status });
                    });
                }

                const isUPI = String(order.payment_method || "").toUpperCase() === "UPI";
                const isPaid = String(order.payment_status || "").toUpperCase() === "PAID" || order.status === "paid" || order.status === "out_for_delivery";
                if (isUPI && !isPaid) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { paymentNotVerified: true, paymentStatus: order.payment_status });
                    });
                }

                const updateSql = `
                    UPDATE orders
                    SET status = 'completed',
                        payment_status = CASE
                            WHEN UPPER(payment_method) = 'COD' THEN 'PAID'
                            ELSE payment_status
                        END
                    WHERE order_id = ?
                `;

                connection.query(updateSql, [orderId], (updErr) => {
                    if (updErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(updErr);
                        });
                    }

                    connection.commit((commitErr) => {
                        if (commitErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(commitErr);
                            });
                        }

                        connection.release();
                        callback(null, {
                            success: true,
                            orderId,
                            buyerId: order.buyer_id
                        });
                    });
                });
            });
        });
    });
};


// ==========================================
// MARK OUT FOR DELIVERY
// ==========================================

exports.markOutForDelivery = (orderId, farmerId, callback) => {
    const sql = `
        UPDATE orders
        SET status = 'out_for_delivery'
        WHERE order_id = ?
          AND farmer_id = ?
          AND (
              (UPPER(payment_method) = 'COD' AND status = 'accepted')
              OR (UPPER(payment_method) = 'UPI' AND status IN ('accepted', 'paid') AND UPPER(payment_status) = 'PAID')
          )
    `;

    db.query(sql, [orderId, farmerId], (err, result) => {
        if (err) return callback(err);
        if (result.affectedRows === 0) {
            return callback(null, { notAllowed: true });
        }
        return callback(null, { success: true, orderId });
    });
};


// ==========================================
// SUBMIT UPI TRANSACTION REFERENCE (Buyer)
// Moves payment_status to AWAITING_VERIFICATION (never directly PAID)
// ==========================================

exports.submitUpiReference = (orderId, buyerId, transactionId, callback) => {
    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectSql = `
                SELECT order_id, buyer_id, farmer_id, status, payment_method, payment_status, transaction_id
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectSql, [orderId], (selErr, rows) => {
                if (selErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selErr);
                    });
                }

                if (!rows || rows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = rows[0];
                if (Number(order.buyer_id) !== Number(buyerId)) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { unauthorized: true });
                    });
                }

                if (String(order.payment_method || "").toUpperCase() !== "UPI") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notUpiOrder: true });
                    });
                }

                if (!["accepted", "awaiting_payment"].includes(order.status)) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { invalidOrderStatus: true, currentStatus: order.status });
                    });
                }

                const currentPayStatus = String(order.payment_status || "PENDING").toUpperCase();
                if (currentPayStatus === "PAID") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { alreadyPaid: true });
                    });
                }
                if (currentPayStatus === "AWAITING_VERIFICATION") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { alreadySubmitted: true });
                    });
                }

                // Prevent reuse of an already submitted UPI transaction reference across orders
                const dupSql = `
                    SELECT order_id
                    FROM orders
                    WHERE transaction_id = ? AND order_id <> ?
                    LIMIT 1
                `;

                connection.query(dupSql, [transactionId, orderId], (dupErr, dupRows) => {
                    if (dupErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(dupErr);
                        });
                    }

                    if (dupRows && dupRows.length > 0) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(null, { duplicateTransactionId: true });
                        });
                    }

                    const updateSql = `
                        UPDATE orders
                        SET payment_status = 'AWAITING_VERIFICATION',
                            transaction_id = ?,
                            payment_submitted_at = NOW(),
                            payment_verified_at = NULL,
                            payment_verified_by = NULL
                        WHERE order_id = ?
                    `;

                    connection.query(updateSql, [transactionId, orderId], (updErr) => {
                        if (updErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(updErr);
                            });
                        }

                        connection.commit((commitErr) => {
                            if (commitErr) {
                                return connection.rollback(() => {
                                    connection.release();
                                    callback(commitErr);
                                });
                            }

                            connection.release();
                            callback(null, {
                                success: true,
                                orderId,
                                payment_status: "AWAITING_VERIFICATION",
                                transaction_id: transactionId
                            });
                        });
                    });
                });
            });
        });
    });
};


// ==========================================
// VERIFY OR REJECT UPI PAYMENT (Farmer / Admin)
// ==========================================

exports.verifyUpiPaymentStatus = (orderId, verifierId, targetPaymentStatus, callback) => {
    if (!["PAID", "FAILED"].includes(targetPaymentStatus)) {
        return callback(new Error("Invalid target payment status."));
    }

    db.getConnection((connErr, connection) => {
        if (connErr) return callback(connErr);

        connection.beginTransaction((txErr) => {
            if (txErr) {
                connection.release();
                return callback(txErr);
            }

            const selectSql = `
                SELECT order_id, buyer_id, farmer_id, status, payment_method, payment_status, transaction_id
                FROM orders
                WHERE order_id = ?
                FOR UPDATE
            `;

            connection.query(selectSql, [orderId], (selErr, rows) => {
                if (selErr) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(selErr);
                    });
                }

                if (!rows || rows.length === 0) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notFound: true });
                    });
                }

                const order = rows[0];
                if (String(order.payment_method || "").toUpperCase() !== "UPI") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notUpiOrder: true });
                    });
                }

                if (!["accepted", "awaiting_payment", "paid"].includes(order.status)) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { invalidOrderStatus: true, currentStatus: order.status });
                    });
                }

                const currentPayStatus = String(order.payment_status || "PENDING").toUpperCase();
                if (currentPayStatus === "PAID") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { alreadyPaid: true });
                    });
                }

                if (currentPayStatus !== "AWAITING_VERIFICATION") {
                    return connection.rollback(() => {
                        connection.release();
                        callback(null, { notAwaitingVerification: true, currentPaymentStatus: currentPayStatus });
                    });
                }

                const updateSql = `
                    UPDATE orders
                    SET payment_status = ?,
                        payment_verified_at = NOW(),
                        payment_verified_by = ?
                    WHERE order_id = ?
                `;

                connection.query(updateSql, [targetPaymentStatus, verifierId, orderId], (updErr) => {
                    if (updErr) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(updErr);
                        });
                    }

                    connection.commit((commitErr) => {
                        if (commitErr) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(commitErr);
                            });
                        }

                        connection.release();
                        callback(null, {
                            success: true,
                            orderId,
                            payment_status: targetPaymentStatus,
                            transaction_id: order.transaction_id
                        });
                    });
                });
            });
        });
    });
};
