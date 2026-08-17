const express = require("express");

const router = express.Router();

const profileController =
    require("../controllers/profileController");

const verifyToken =
    require("../middleware/authMiddleware");


// GET logged-in user's profile

router.get(
    "/",
    verifyToken,
    profileController.getProfile
);


// UPDATE logged-in user's profile

router.put(
    "/",
    verifyToken,
    profileController.updateProfile
);


module.exports = router;