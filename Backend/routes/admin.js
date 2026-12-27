const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const verifyToken = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/authMiddleware");

// Enforce Admin role for all admin routes
router.use(verifyToken);
router.use(authorizeRoles("admin"));

router.get("/dashboard", adminController.getDashboard);
router.get("/farmers", adminController.getFarmers);
router.get("/farmers/:id", adminController.getFarmerById);
router.get("/crops", adminController.getAllCropListings);
router.get("/buyers", adminController.getBuyers);
router.get("/buyers/:id", adminController.getBuyerById);
router.get("/analytics", adminController.getAnalytics);
router.get("/activity", adminController.getRecentActivity);

// GOVERNMENT SCHEMES
router.get("/government", adminController.getGovernmentSchemes);
router.post("/government", adminController.addGovernmentScheme);
router.get("/government/:id", adminController.getGovernmentSchemeById);
router.put("/government/:id", adminController.updateGovernmentScheme);
router.delete("/government/:id", adminController.deleteGovernmentScheme);

// SCRAPE & SYNC GOVERNMENT SCHEMES VIA SELENIUM
router.post("/government/scrape", adminController.scrapeGovernmentSchemes);

module.exports = router;
