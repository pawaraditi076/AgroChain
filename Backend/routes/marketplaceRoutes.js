const express = require("express");

const router = express.Router();

const marketplaceController =
    require("../controllers/marketplaceController");

const verifyToken =
    require("../middleware/authMiddleware");


// Get all available crops
router.get(
    "/crops",
    verifyToken,
    marketplaceController.getAvailableCrops
);


module.exports = router;