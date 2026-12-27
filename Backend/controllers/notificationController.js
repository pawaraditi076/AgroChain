const notificationModel =
    require("../models/notificationModel");


// ==========================================
// GET MY NOTIFICATIONS
// GET /api/notifications
// ==========================================

exports.getNotifications = (req, res) => {

    const userId =
        req.user.user_id;

    notificationModel.getNotificationsByUser(
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Notifications Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch notifications"

                });

            }


            res.status(200).json({

                success: true,

                count: result.length,

                data: result

            });

        }
    );

};


// ==========================================
// GET UNREAD COUNT
// GET /api/notifications/unread-count
// ==========================================

exports.getUnreadCount = (req, res) => {

    const userId =
        req.user.user_id;


    notificationModel.getUnreadCount(
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Unread Count Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to get unread count"

                });

            }


            res.status(200).json({

                success: true,

                unread_count:
                    Number(
                        result[0]?.unread_count || 0
                    )

            });

        }
    );

};


// ==========================================
// GET NOTIFICATION BY ID
// GET /api/notifications/:id
// ==========================================

exports.getNotificationById = (
    req,
    res
) => {

    const userId =
        req.user.user_id;

    const notificationId =
        req.params.id;


    notificationModel.getNotificationById(
        notificationId,
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Notification Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch notification"

                });

            }


            if (result.length === 0) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Notification not found"

                });

            }


            res.status(200).json({

                success: true,

                data: result[0]

            });

        }
    );

};


// ==========================================
// MARK ONE AS READ
// PUT /api/notifications/:id/read
// ==========================================

exports.markAsRead = (
    req,
    res
) => {

    const userId =
        req.user.user_id;

    const notificationId =
        req.params.id;


    notificationModel.markAsRead(
        notificationId,
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Mark Notification Read Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to update notification"

                });

            }


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Notification not found"

                });

            }


            res.status(200).json({

                success: true,

                message:
                    "Notification marked as read"

            });

        }
    );

};


// ==========================================
// MARK ALL AS READ
// PUT /api/notifications/read-all
// ==========================================

exports.markAllAsRead = (
    req,
    res
) => {

    const userId =
        req.user.user_id;


    notificationModel.markAllAsRead(
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Mark All Notifications Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to update notifications"

                });

            }


            res.status(200).json({

                success: true,

                message:
                    "All notifications marked as read",

                updated:
                    result.affectedRows

            });

        }
    );

};