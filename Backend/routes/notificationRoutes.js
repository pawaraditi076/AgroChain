const express = require("express");

const router =
    express.Router();

const notificationController =
    require("../controllers/notificationController");

const verifyToken =
    require("../middleware/authMiddleware");


// ==========================================
// GET ALL NOTIFICATIONS
// ==========================================

router.get(
    "/",
    verifyToken,
    notificationController.getNotifications
);


// ==========================================
// GET UNREAD COUNT
// IMPORTANT: BEFORE /:id
// ==========================================

router.get(
    "/unread-count",
    verifyToken,
    notificationController.getUnreadCount
);


// ==========================================
// MARK ALL AS READ
// IMPORTANT: BEFORE /:id
// ==========================================

router.put(
    "/read-all",
    verifyToken,
    notificationController.markAllAsRead
);


// ==========================================
// MARK ONE AS READ
// ==========================================

router.put(
    "/:id/read",
    verifyToken,
    notificationController.markAsRead
);


// ==========================================
// GET BY ID
// ==========================================

router.get(
    "/:id",
    verifyToken,
    notificationController.getNotificationById
);


module.exports = router;