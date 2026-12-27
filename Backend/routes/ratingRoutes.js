const express = require("express");

const router = express.Router();

const ratingController =
    require("../controllers/ratingController");

const authMiddleware =
    require("../middleware/authMiddleware");
const { authorizeRoles } =
    require("../middleware/authMiddleware");


// ==========================================
// ADD RATING (Buyer only)
// ==========================================

router.post(
    "/",
    authMiddleware,
    authorizeRoles("buyer"),
    ratingController.addRating
);


// ==========================================
// LOGGED-IN FARMER RATING SUMMARY
// ==========================================

router.get(
    "/farmer",
    authMiddleware,
    ratingController.getFarmerRatingSummary
);


// ==========================================
// LOGGED-IN FARMER REVIEWS
// ==========================================

router.get(
    "/farmer/reviews",
    authMiddleware,
    ratingController.getFarmerReviews
);


// ==========================================
// PARTICULAR FARMER RATING SUMMARY
// Used by Buyer Dashboard
// ==========================================

router.get(
    "/farmer/:farmerId",
    authMiddleware,
    ratingController.getFarmerRatingById
);


// ==========================================
// PARTICULAR FARMER REVIEWS
// Used by Buyer Dashboard
// ==========================================

router.get(
    "/farmer/:farmerId/reviews",
    authMiddleware,
    ratingController.getFarmerReviewsById
);


// ==========================================
// RATING FOR PARTICULAR ORDER
// ==========================================

router.get(
    "/order/:orderId",
    authMiddleware,
    ratingController.getRatingByOrder
);


module.exports = router;