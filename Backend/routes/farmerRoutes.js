const express = require("express");

const router = express.Router();

const farmerController =
    require("../controllers/farmerController");

const verifyToken =
    require("../middleware/authMiddleware");


// ==========================================
// GET FARMER PROFILE
// ==========================================

router.get(
    "/profile",
    verifyToken,
    farmerController.getFarmerProfile
);


// ==========================================
// UPDATE FARMER PROFILE
// ==========================================

router.put(
    "/profile",
    verifyToken,
    farmerController.updateFarmerProfile
);


module.exports = router;