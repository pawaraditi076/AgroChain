const https = require("https");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");
const db = require("../config/db");
const model = require("../models/cropRecommendationModel");

const ML_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

const decimalRegex = /^\d+(\.\d{1,3})?$/;

const REFERENCE_MARKET_PRICES = {
    rice: 36,
    maize: 24,
    corn: 24,
    chickpea: 58,
    kidneybeans: 85,
    pigeonpeas: 92,
    mothbeans: 74,
    mungbean: 80,
    blackgram: 78,
    lentil: 72,
    pomegranate: 110,
    banana: 35,
    mango: 80,
    grapes: 65,
    watermelon: 18,
    muskmelon: 25,
    apple: 130,
    orange: 50,
    papaya: 28,
    coconut: 32,
    cotton: 68,
    jute: 42,
    coffee: 180,
    tomato: 35,
    onion: 28,
    potato: 25
};

function postJson(urlString, body) {
    return new Promise((resolve, reject) => {
        const url = new URL(urlString);
        const data = JSON.stringify(body);
        const client = url.protocol === "https:" ? https : require("http");
        const req = client.request({
            hostname: url.hostname,
            port: url.port || (url.protocol === "https:" ? 443 : 80),
            path: url.pathname,
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(data)
            }
        }, (res) => {
            let raw = "";
            res.on("data", chunk => raw += chunk);
            res.on("end", () => {
                try {
                    const parsed = JSON.parse(raw || "{}");
                    if (res.statusCode >= 200 && res.statusCode < 300) resolve(parsed);
                    else reject(new Error(parsed.detail || parsed.message || "ML service error"));
                } catch (e) { reject(e); }
            });
        });
        req.on("error", reject);
        req.write(data);
        req.end();
    });
}

function getMarketInfo(cropName) {
    return new Promise((resolve) => {
        const cleanName = String(cropName).trim().toLowerCase();
        const basePrice = REFERENCE_MARKET_PRICES[cleanName] || 40;

        const sql = `
            SELECT COUNT(*) AS active_listings, AVG(price) AS avg_price
            FROM crops
            WHERE LOWER(crop_name) LIKE ? AND status = 'active'
        `;

        db.query(sql, [`%${cleanName}%`], (err, rows) => {
            if (err || !rows || rows.length === 0) {
                return resolve({
                    market_price: `₹${basePrice}/Kg`,
                    availability: "High Demand (No active local listings)",
                    active_listings: 0
                });
            }

            const count = rows[0].active_listings || 0;
            const avgPrice = rows[0].avg_price ? Number(rows[0].avg_price).toFixed(2) : basePrice;

            resolve({
                market_price: `₹${avgPrice}/Kg`,
                availability: count > 0 ? `Available on Marketplace (${count} listings)` : "High Demand in local market",
                active_listings: count
            });
        });
    });
}

exports.predict = async (req, res) => {
    try {
        if (req.user?.role !== "farmer") {
            return res.status(403).json({ success: false, message: "Only farmers can use crop recommendation." });
        }

        const required = ["nitrogen", "phosphorus", "potassium", "ph", "soil_moisture", "temperature", "humidity", "rainfall"];
        const missing = required.filter(k => req.body[k] === undefined || req.body[k] === "");
        if (missing.length) {
            return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(", ")}` });
        }

        // Validate number limits and decimal precision (max 3 decimal digits)
        const numericChecks = [
            { field: "nitrogen", val: req.body.nitrogen, min: 0, max: 300, name: "Nitrogen (N)" },
            { field: "phosphorus", val: req.body.phosphorus, min: 0, max: 300, name: "Phosphorus (P)" },
            { field: "potassium", val: req.body.potassium, min: 0, max: 400, name: "Potassium (K)" },
            { field: "ph", val: req.body.ph, min: 0, max: 14, name: "Soil pH" },
            { field: "soil_moisture", val: req.body.soil_moisture, min: 0, max: 100, name: "Soil Moisture" },
            { field: "temperature", val: req.body.temperature, min: -10, max: 60, name: "Temperature" },
            { field: "humidity", val: req.body.humidity, min: 0, max: 100, name: "Humidity" },
            { field: "rainfall", val: req.body.rainfall, min: 0, max: 2000, name: "Rainfall" }
        ];

        for (const item of numericChecks) {
            const strVal = String(item.val).trim();
            const numVal = Number(strVal);
            if (isNaN(numVal)) {
                return res.status(400).json({ success: false, message: `${item.name} must be a valid number.` });
            }
            if (numVal < item.min || numVal > item.max) {
                return res.status(400).json({
                    success: false,
                    message: `${item.name} must be between ${item.min} and ${item.max}. (Negative values are not permitted).`
                });
            }
            if (!decimalRegex.test(strVal)) {
                return res.status(400).json({
                    success: false,
                    message: `${item.name} can have at most 3 digits after the decimal point.`
                });
            }
        }

        // pH Range: Actual soil pH range check
        const phVal = Number(req.body.ph);
        if (phVal < 3.0 || phVal > 10.0) {
            return res.status(400).json({
                success: false,
                message: `Soil pH value ${phVal} is outside the standard agricultural plant-growth range (3.5 to 9.5). Actual scientific range is 0 to 14.`
            });
        }

        const toNumOrDefault = (val, fallback) =>
            val !== undefined && val !== null && String(val).trim() !== ""
                ? Number(val)
                : fallback;

        const prediction = await postJson(`${ML_URL}/predict`, {
            nitrogen: Number(req.body.nitrogen),
            phosphorus: Number(req.body.phosphorus),
            potassium: Number(req.body.potassium),
            ph: phVal,
            soil_moisture: Number(req.body.soil_moisture),
            temperature: Number(req.body.temperature),
            humidity: Number(req.body.humidity),
            rainfall: Number(req.body.rainfall),
            soil_type: toNumOrDefault(req.body.soil_type, 2),
            sunlight_exposure: toNumOrDefault(req.body.sunlight_exposure, 7),
            wind_speed: toNumOrDefault(req.body.wind_speed, 10),
            organic_matter: toNumOrDefault(req.body.organic_matter, 3),
            irrigation_frequency: toNumOrDefault(req.body.irrigation_frequency, 3)
        });

        const toFinitePct = (val) => {
            if (val === null || val === undefined || val === "" || typeof val === "boolean") return null;
            const num = Number(val);
            return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : null;
        };

        // Enrich with market prices, validate scores, sort strictly descending, and keep Top 5
        const rawRecommendations = Array.isArray(prediction.recommendations) ? prediction.recommendations : [];
        const validRecommendations = rawRecommendations
            .filter((rec) => {
                if (!rec || typeof rec.crop !== "string" || !rec.crop.trim()) return false;
                return toFinitePct(rec.suitability) !== null || toFinitePct(rec.confidence) !== null;
            })
            .map((rec) => {
                const conf = toFinitePct(rec.confidence);
                const suit = toFinitePct(rec.suitability) ?? conf;
                return {
                    ...rec,
                    crop: rec.crop.trim(),
                    confidence: conf !== null ? Number(conf.toFixed(2)) : Number(suit.toFixed(2)),
                    suitability: Number(suit.toFixed(2))
                };
            })
            .sort((a, b) => {
                const primaryDiff = (b.suitability ?? b.confidence) - (a.suitability ?? a.confidence);
                if (primaryDiff !== 0) return primaryDiff;
                const confDiff = (b.confidence ?? 0) - (a.confidence ?? 0);
                if (confDiff !== 0) return confDiff;
                return a.crop.localeCompare(b.crop);
            })
            .slice(0, 5);

        const enrichedRecommendations = await Promise.all(
            validRecommendations.map(async (rec) => {
                const marketInfo = await getMarketInfo(rec.crop);
                return {
                    ...rec,
                    market_price: marketInfo.market_price,
                    availability: marketInfo.availability,
                    active_listings: marketInfo.active_listings
                };
            })
        );

        const payload = {
            user_id: req.user.user_id,
            state: req.body.state || null,
            district: req.body.district || null,
            season: req.body.season || null,
            land_area: req.body.land_area || null,
            soil_type: req.body.soil_type || null,
            nitrogen: Number(req.body.nitrogen),
            phosphorus: Number(req.body.phosphorus),
            potassium: Number(req.body.potassium),
            ph: phVal,
            soil_moisture: Number(req.body.soil_moisture),
            temperature: Number(req.body.temperature),
            humidity: Number(req.body.humidity),
            rainfall: Number(req.body.rainfall),
            recommendations: enrichedRecommendations,
            model_version: prediction.model_version
        };

        model.saveRecommendation(payload, (err, result) => {
            if (err) {
                console.error("Save crop recommendation error:", err);
                return res.status(500).json({ success: false, message: "Prediction generated but could not be saved." });
            }
            res.json({
                success: true,
                id: result.insertId,
                ...prediction,
                recommendations: enrichedRecommendations
            });
        });
    } catch (error) {
        console.error("Crop recommendation error:", error.message);
        res.status(503).json({
            success: false,
            message: "Crop recommendation service is unavailable. Please ensure the ML service is running.",
            error: error.message
        });
    }
};

exports.extractReport = async (req, res) => {
    try {
        if (req.user?.role !== "farmer") {
            return res.status(403).json({
                success: false,
                message: "Only farmers can extract soil reports for crop recommendation."
            });
        }

        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please upload a non-empty soil test report PDF or image."
            });
        }

        const originalName = req.file.originalname || "soil-report.pdf";
        const ext = path.extname(originalName).toLowerCase();

        // Quick structural check for PDF files before forwarding
        if (ext === ".pdf" || (req.file.mimetype || "").toLowerCase().includes("pdf")) {
            const headerSlice = req.file.buffer.slice(0, 1024).toString("latin1");
            if (!headerSlice.includes("%PDF-")) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or corrupted PDF file. Please upload a valid PDF soil test report."
                });
            }
        }

        const formData = new FormData();
        formData.append("file", req.file.buffer, {
            filename: originalName,
            contentType: req.file.mimetype || "application/octet-stream"
        });

        const mlResponse = await axios.post(`${ML_URL}/extract-soil-report`, formData, {
            headers: {
                ...formData.getHeaders()
            },
            timeout: 60000,
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        const mlData = mlResponse.data || {};
        return res.status(200).json({
            success: true,
            message: mlData.message || "Soil report extracted successfully.",
            filename: mlData.filename || originalName,
            detected_file_type: mlData.detected_file_type || ext.replace(".", ""),
            extracted: mlData.extracted || {},
            extracted_fields: mlData.extracted_fields || [],
            missing_fields: mlData.missing_fields || [],
            warnings: mlData.warnings || [],
            needs_review: Boolean(mlData.needs_review)
        });
    } catch (error) {
        if (error.response) {
            const status = error.response.status || 400;
            const detail =
                error.response.data?.detail ||
                error.response.data?.message ||
                "Could not extract soil parameters from the uploaded report.";
            return res.status(status).json({
                success: false,
                message: detail
            });
        }

        console.error("Soil report extraction error:", error.message);
        return res.status(503).json({
            success: false,
            message: "Soil report extraction service is unavailable. Please ensure the ML service is running."
        });
    }
};

exports.history = (req, res) => {
    if (req.user?.role !== "farmer") return res.status(403).json({ success: false, message: "Only farmers can view this history." });
    model.getHistory(req.user.user_id, (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: err.message });
        const data = rows.map(row => ({
            ...row,
            recommended_crops: typeof row.recommended_crops === "string" ? JSON.parse(row.recommended_crops) : row.recommended_crops
        }));
        res.json({ success: true, data });
    });
};
