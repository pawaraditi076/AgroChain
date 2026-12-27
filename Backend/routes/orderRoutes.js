const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const verifyToken = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

// ==========================================
// ORDERS
// ==========================================

// Add Order (Buyer only)
router.post(
    "/",
    verifyToken,
    authorizeRoles("buyer"),
    orderController.addOrder
);

// Get Buyer Orders (Buyer or Admin)
router.get(
    "/buyer",
    verifyToken,
    authorizeRoles("buyer", "admin"),
    orderController.getBuyerOrders
);

// Get Farmer Orders (Farmer or Admin)
router.get(
    "/farmer",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    orderController.getFarmerOrders
);

// Get Order UPI QR Code (Buyer, Farmer, or Admin)
router.get(
    "/:id/upi-qr",
    verifyToken,
    authorizeRoles("buyer", "farmer", "admin"),
    orderController.getOrderUpiQr
);

// Get Order By ID (Farmer, Buyer, or Admin)
router.get(
    "/:id",
    verifyToken,
    authorizeRoles("farmer", "buyer", "admin"),
    orderController.getOrderById
);

// Update Order Status (Farmer or Admin)
router.put(
    "/:id/status",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    orderController.updateOrderStatus
);

// Submit UPI Payment Reference / Confirmation (Buyer only -> sets AWAITING_VERIFICATION)
router.post(
    "/:id/upi-reference",
    verifyToken,
    authorizeRoles("buyer"),
    orderController.verifyUpiPayment
);

// Compatibility alias for Buyer UPI confirmation submission
router.post(
    "/:id/verify-upi",
    verifyToken,
    authorizeRoles("buyer"),
    orderController.verifyUpiPayment
);

// Verify / Reject Submitted UPI Payment (Authorized Farmer or Admin only)
router.put(
    "/:id/payment-verify",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    orderController.verifyOrderPayment
);

// Cancel Order (Buyer only)
router.put(
    "/:id/cancel",
    verifyToken,
    authorizeRoles("buyer"),
    orderController.cancelOrder
);

module.exports = router;
