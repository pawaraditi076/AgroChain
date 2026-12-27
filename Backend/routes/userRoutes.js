const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const verifyToken = require("../middleware/authMiddleware");

// Registration, login, and Google OAuth
router.post("/register", userController.registerUser);
router.post("/login", userController.loginUser);
router.get("/google-config", userController.getGoogleConfig);
router.post("/google", userController.googleAuth);

// Session verification & logout
router.get("/me", verifyToken, userController.getCurrentUser);
router.post("/logout", verifyToken, userController.logoutUser);

// Password recovery
router.post("/forgot-password", userController.forgotPassword);
router.post("/verify-reset-otp", userController.verifyResetOTP);
router.get("/verify-reset-token", userController.verifyResetToken);
router.post("/verify-reset-token", userController.verifyResetToken);
router.put("/reset-password", userController.resetPassword);

module.exports = router;
