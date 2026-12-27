
const db = require("../config/db");
const { getIO } = require("../config/socket");
const { sendEmail } = require("../services/emailService");
const { sendSMS } = require("../services/smsService");

// ==========================================
// HELPER: EMIT REAL-TIME NOTIFICATION
// ==========================================

const emitNotification = (userId, notification) => {
    try {
        getIO()
            .to(`user:${userId}`)
            .emit("notification:new", notification);
    } catch (error) {
        // Socket errors must not undo a database save.
        console.error(
            "Socket notification delivery error:",
            error.message
        );
    }
};

// ==========================================
// HELPER: SEND EMAIL TO THE CORRECT USER
// Uses the recipient's user_id to look up
// their registered email in the users table.
// ==========================================

const sendNotificationEmail = (userId, notification) => {
    const sql = `
        SELECT email
        FROM users
        WHERE user_id = ?
        LIMIT 1
    `;

    db.query(sql, [userId], async (err, rows) => {
        if (err) {
            console.error(
                "Recipient email lookup failed:",
                err.message
            );
            return;
        }

        if (!rows || rows.length === 0 || !rows[0].email) {
            console.warn(
                `No registered email found for SmartFarm user ${userId}`
            );
            return;
        }

        try {
            await sendEmail({
                to: rows[0].email,
                subject: `SmartFarm: ${notification.title}`,
                text: [
                    "Hello,",
                    "",
                    notification.title,
                    "",
                    notification.message ||
                        "You have a new notification.",
                    "",
                    "Please sign in to SmartFarm to view further details.",
                    "",
                    "SmartFarm Team"
                ].join("\n")
            });

            console.log(
                `Notification email sent to SmartFarm user ${userId}`
            );
        } catch (emailError) {
            // Email failure must not affect the order or
            // the saved/in-app notification.
            console.error(
                `Notification email failed for user ${userId}:`,
                emailError.message
            );
        }
    });
};

// ==========================================
// HELPER: SEND SMS TO THE CORRECT USER
// Uses the recipient's user_id to look up
// their registered phone and role.
// ==========================================

const sendNotificationSMS = (userId, notification) => {
    const sql = `
        SELECT phone, role, full_name
        FROM users
        WHERE user_id = ?
        LIMIT 1
    `;

    db.query(sql, [userId], async (err, rows) => {
        if (err) {
            console.error("Recipient SMS phone lookup failed:", err.message);
            return;
        }

        if (!rows || rows.length === 0 || !rows[0].phone) {
            return;
        }

        try {
            await sendSMS({
                to: rows[0].phone,
                message: `${notification.title}: ${notification.message || ''}`,
                role: rows[0].role
            });
        } catch (smsError) {
            console.error(
                `Notification SMS failed for user ${userId}:`,
                smsError.message
            );
        }
    });
};

// ==========================================
// GET ALL NOTIFICATIONS FOR USER
// ==========================================

exports.getNotificationsByUser = (userId, callback) => {
    const sql = `
        SELECT
            n.notification_id,
            n.user_id,
            n.order_id,
            n.type,
            n.title,
            n.message,
            n.is_read,
            n.created_at
        FROM notifications n
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
    `;

    db.query(sql, [userId], callback);
};

// ==========================================
// GET UNREAD NOTIFICATION COUNT
// ==========================================

exports.getUnreadCount = (userId, callback) => {
    const sql = `
        SELECT COUNT(*) AS unread_count
        FROM notifications
        WHERE user_id = ?
        AND is_read = FALSE
    `;

    db.query(sql, [userId], callback);
};

// ==========================================
// GET NOTIFICATION BY ID
// ==========================================

exports.getNotificationById = (
    notificationId,
    userId,
    callback
) => {
    const sql = `
        SELECT
            notification_id,
            user_id,
            order_id,
            type,
            title,
            message,
            is_read,
            created_at
        FROM notifications
        WHERE notification_id = ?
        AND user_id = ?
    `;

    db.query(
        sql,
        [notificationId, userId],
        callback
    );
};

// ==========================================
// MARK ONE NOTIFICATION AS READ
// ==========================================

exports.markAsRead = (
    notificationId,
    userId,
    callback
) => {
    const sql = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE notification_id = ?
        AND user_id = ?
    `;

    db.query(
        sql,
        [notificationId, userId],
        callback
    );
};

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// ==========================================

exports.markAllAsRead = (userId, callback) => {
    const sql = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE user_id = ?
        AND is_read = FALSE
    `;

    db.query(sql, [userId], callback);
};

// ==========================================
// CREATE NOTIFICATION
// 1. Save in MySQL.
// 2. Emit through Socket.IO.
// 3. Email the notification recipient.
// ==========================================

exports.createNotification = (
    userId,
    orderId,
    type,
    title,
    message,
    callback,
    options = {}
) => {
    const sql = `
        INSERT INTO notifications
        (
            user_id,
            order_id,
            type,
            title,
            message,
            is_read
        )
        VALUES (?, ?, ?, ?, ?, FALSE)
    `;

    db.query(
        sql,
        [
            userId,
            orderId || null,
            type,
            title,
            message
        ],
        (err, result) => {
            if (err) {
                return callback(err);
            }

            const selectSql = `
                SELECT
                    notification_id,
                    user_id,
                    order_id,
                    type,
                    title,
                    message,
                    is_read,
                    created_at
                FROM notifications
                WHERE notification_id = ?
                  AND user_id = ?
            `;

            db.query(
                selectSql,
                [result.insertId, userId],
                (selectErr, rows) => {
                    if (selectErr) {
                        console.error(
                            "Fetch saved notification error:",
                            selectErr.message
                        );

                        // The INSERT succeeded. Do not report
                        // a successful save as a failed save.
                        return callback(null, result);
                    }

                    if (rows && rows.length > 0) {
                        const notification = rows[0];

                        // In-app real-time delivery.
                        emitNotification(
                            notification.user_id,
                            notification
                        );

                        // Email delivery to the same user (unless caller already sent a dedicated email).
                        if (!options.skipEmail) {
                            sendNotificationEmail(
                                notification.user_id,
                                notification
                            );
                        }

                        // SMS delivery to the registered mobile number.
                        sendNotificationSMS(
                            notification.user_id,
                            notification
                        );
                    }

                    return callback(null, result);
                }
            );
        }
    );
};

// ==========================================
// GET ALL ADMIN USERS
// ==========================================

exports.getAdminUsers = (callback) => {
    const sql = `
        SELECT user_id
        FROM users
        WHERE role = 'admin'
    `;

    db.query(sql, callback);
};

// ==========================================
// CREATE NOTIFICATION FOR ALL ADMINS
// 1. Save notifications in MySQL.
// 2. Emit each notification to its owner.
// 3. Email each admin at their registered address.
// ==========================================

exports.createAdminNotification = (
    orderId,
    type,
    title,
    message,
    callback
) => {
    exports.getAdminUsers((err, admins) => {
        if (err) {
            return callback(err);
        }

        if (!admins || admins.length === 0) {
            return callback(null, {
                affectedRows: 0
            });
        }

        const values = admins.map((admin) => [
            admin.user_id,
            orderId || null,
            type,
            title,
            message,
            false
        ]);

        const sql = `
            INSERT INTO notifications
            (
                user_id,
                order_id,
                type,
                title,
                message,
                is_read
            )
            VALUES ?
        `;

        db.query(sql, [values], (insertErr, result) => {
            if (insertErr) {
                return callback(insertErr);
            }

            const firstId = result.insertId;
            const count = result.affectedRows;

            const selectSql = `
                SELECT
                    notification_id,
                    user_id,
                    order_id,
                    type,
                    title,
                    message,
                    is_read,
                    created_at
                FROM notifications
                WHERE notification_id BETWEEN ? AND ?
                  AND type = ?
                ORDER BY notification_id ASC
            `;

            db.query(
                selectSql,
                [firstId, firstId + count - 1, type],
                (selectErr, rows) => {
                    if (selectErr) {
                        console.error(
                            "Fetch admin notifications error:",
                            selectErr.message
                        );

                        return callback(null, result);
                    }

                    rows.forEach((notification) => {
                        // Deliver to the specific admin.
                        emitNotification(
                            notification.user_id,
                            notification
                        );

                        // Email that admin.
                        sendNotificationEmail(
                            notification.user_id,
                            notification
                        );

                        // SMS that admin.
                        sendNotificationSMS(
                            notification.user_id,
                            notification
                        );
                    });

                    return callback(null, result);
                }
            );
        });
    });
};
