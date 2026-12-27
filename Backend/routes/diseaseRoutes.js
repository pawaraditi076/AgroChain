const express = require("express");
const multer = require("multer");

const {
    detectDisease
} = require("../controllers/diseaseController");

const router = express.Router();

// Store uploaded image temporarily in memory
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// POST /api/disease/detect
router.post(
    "/detect",
    upload.single("image"),
    detectDisease
);

module.exports = router;