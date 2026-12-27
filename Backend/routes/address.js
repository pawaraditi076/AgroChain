const express = require("express");

const router = express.Router();

const addressController = require("../controllers/addressController");
const authMiddleware = require("../middleware/authMiddleware");

// LOOKUP PINCODE (Protected or Public)
router.get("/lookup/:pincode", addressController.lookupPincode);

router.get(
    "/",
    authMiddleware,
    addressController.getAddress
);

router.post(
    "/",
    authMiddleware,
    addressController.saveAddress
);

router.put(
    "/",
    authMiddleware,
    addressController.updateAddress
);

module.exports = router;
