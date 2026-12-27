const express = require("express");
const path = require("path");
const multer = require("multer");
const verifyToken = require("../middleware/authMiddleware");
const controller = require("../controllers/cropRecommendationController");

const router = express.Router();

const allowedExtensions = new Set([
    ".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp",
    ".docx", ".txt", ".csv", ".xlsx", ".xls"
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        const mime = (file.mimetype || "").toLowerCase();
        if (allowedExtensions.has(ext) || mime.includes("pdf") || mime.startsWith("image/") || mime.startsWith("text/")) {
            return cb(null, true);
        }
        return cb(new Error("Unsupported file format. Please upload a PDF, image, DOCX, TXT, CSV, or XLSX soil report."));
    }
});

const handleReportUpload = (req, res, next) => {
    upload.single("file")(req, res, (err) => {
        if (err) {
            const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
            return res.status(statusCode).json({
                success: false,
                message: err.code === "LIMIT_FILE_SIZE"
                    ? "File is too large. Maximum upload size is 10 MB."
                    : (err.message || "Invalid file upload.")
            });
        }
        next();
    });
};

router.post("/extract-report", verifyToken, handleReportUpload, controller.extractReport);
router.post("/predict", verifyToken, controller.predict);
router.get("/history", verifyToken, controller.history);

module.exports = router;