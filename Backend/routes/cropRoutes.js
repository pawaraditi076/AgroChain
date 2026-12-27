const express = require("express");
const router = express.Router();
const cropController = require("../controllers/cropController");
const verifyToken = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// PRE-VERIFY CROP IMAGE
router.post(
    "/verify-image",
    verifyToken,
    upload.single("image"),
    cropController.verifyCropImageEndpoint
);

// ADD CROP (Farmer or Admin)
router.post(
    "/",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    upload.single("image"),
    cropController.addCrop
);

// GET ALL CROPS
router.get(
    "/",
    verifyToken,
    cropController.getAllCrops
);

// GET SINGLE CROP
router.get(
    "/:id",
    verifyToken,
    cropController.getCropById
);

// UPDATE CROP (Farmer or Admin)
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    upload.single("image"),
    cropController.updateCrop
);

// DELETE CROP (Farmer or Admin)
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("farmer", "admin"),
    cropController.deleteCrop
);

module.exports = router;
