const express = require("express");

const router = express.Router();

const cropController =
    require("../controllers/cropController");

const verifyToken =
    require("../middleware/authMiddleware");


// ==========================================
// CROP ROUTES
// ==========================================

// Add Crop
router.post(
    "/",
    verifyToken,
    cropController.addCrop
);


// Get Logged-in Farmer's Crops
router.get(
    "/",
    verifyToken,
    cropController.getAllCrops
);


// Get Single Crop
router.get(
    "/:id",
    verifyToken,
    cropController.getCropById
);


// Edit Crop
router.put(
    "/:id",
    verifyToken,
    cropController.updateCrop
);


// Delete Crop
router.delete(
    "/:id",
    verifyToken,
    cropController.deleteCrop
);


module.exports = router;