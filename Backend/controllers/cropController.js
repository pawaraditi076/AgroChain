const fs = require("fs");
const cropModel = require("../models/cropModel");
const { verifyCropImage } = require("../utils/cropImageVerifier");

// Validation helper: strictly non-negative, greater than zero, max 3 decimals
const decimalRegex = /^\d+(\.\d{1,3})?$/;

function validateCropNumbers(quantity, price) {
    const qStr = String(quantity ?? "").trim();
    const pStr = String(price ?? "").trim();
    const qNum = Number(qStr);
    const pNum = Number(pStr);

    if (isNaN(qNum) || qNum <= 0) {
        return "Weight/quantity must be greater than zero. Negative weights are strictly not allowed.";
    }
    if (!decimalRegex.test(qStr)) {
        return "Quantity/weight can have at most 3 digits after the decimal point (e.g. 10.500).";
    }

    if (isNaN(pNum) || pNum <= 0) {
        return "Price must be greater than zero. Negative prices are strictly not allowed.";
    }
    if (!decimalRegex.test(pStr)) {
        return "Price can have at most 3 digits after the decimal point (e.g. 45.250).";
    }

    return null;
}

function validateCropDescription(cropName, description) {
    if (!description || !cropName) return null;
    const cleanTitle = String(cropName).trim().toLowerCase();
    const cleanDesc = String(description).trim().toLowerCase();

    const commonCrops = [
        { crop: "tomato", synonyms: ["tomato", "tomatoes", "tamatar"] },
        { crop: "onion", synonyms: ["onion", "onions", "kanda", "pyaz"] },
        { crop: "potato", synonyms: ["potato", "potatoes", "batata", "aloo"] },
        { crop: "rice", synonyms: ["rice", "chawal", "paddy", "dhan"] },
        { crop: "wheat", synonyms: ["wheat", "gehun"] },
        { crop: "apple", synonyms: ["apple", "apples", "seb"] },
        { crop: "cotton", synonyms: ["cotton", "kapaas"] }
    ];

    const currentCropGroup = commonCrops.find(c => c.synonyms.some(s => cleanTitle.includes(s)));
    if (currentCropGroup) {
        for (const other of commonCrops) {
            if (other.crop !== currentCropGroup.crop) {
                for (const syn of other.synonyms) {
                    const regex = new RegExp(`(?:^|[\\s.,!?;'"])${syn}(?:[\\s.,!?;'"]|$)`, "i");
                    if (regex.test(cleanDesc) && !currentCropGroup.synonyms.some(s => cleanDesc.includes(s))) {
                        const capExpected = currentCropGroup.crop.charAt(0).toUpperCase() + currentCropGroup.crop.slice(1);
                        const capOther = syn.charAt(0).toUpperCase() + syn.slice(1);
                        return `Description Mismatch Error: Your crop title is '${cropName}', but your description refers to '${capOther}'. Please provide a description matching '${capExpected}'.`;
                    }
                }
            }
        }
    }
    return null;
}

// ==========================================
// ADD CROP
// POST /api/crops
// ==========================================
exports.addCrop = async (req, res) => {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    const farmerId = req.user.user_id;
    const body = req.body || {};

    const cropData = {
        farmer_id: farmerId,
        crop_name: body.crop_name ? String(body.crop_name).trim() : "",
        category: body.category ? String(body.category).trim() : "",
        quantity: body.quantity,
        unit: body.unit || "Kg",
        price: body.price,
        description: body.description || null,
        image: req.file ? `/uploads/crops/${req.file.filename}` : null
    };

    // Required fields validation
    if (!cropData.crop_name || !cropData.category || cropData.quantity === undefined || cropData.price === undefined) {
        if (req.file) {
            try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(400).json({
            success: false,
            message: "Crop name, category, quantity and price are required."
        });
    }

    // Number & decimal validation (negative numbers prohibited, max 3 decimal digits)
    const numberError = validateCropNumbers(cropData.quantity, cropData.price);
    if (numberError) {
        if (req.file) {
            try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(400).json({
            success: false,
            message: numberError
        });
    }

    // Image Verification: Tomato vs Onion vs other crops mismatch check
    if (req.file) {
        try {
            const verification = await verifyCropImage(
                req.file.path,
                cropData.crop_name,
                req.file.originalname
            );

            if (!verification.valid) {
                // Remove mismatched file from disk
                try { fs.unlinkSync(req.file.path); } catch (e) {}

                return res.status(400).json({
                    success: false,
                    isMismatch: true,
                    message: verification.message,
                    detected: verification.detected,
                    expected: verification.expected
                });
            }
        } catch (verErr) {
            console.error("Crop image verification error:", verErr);
        }
    }

    // Description mismatch check
    if (cropData.description) {
        const descError = validateCropDescription(cropData.crop_name, cropData.description);
        if (descError) {
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(400).json({
                success: false,
                message: descError
            });
        }
    }

    cropModel.addCrop(cropData, (err, result) => {
        if (err) {
            console.error("Add Crop Error:", err);
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        res.status(201).json({
            success: true,
            message: "Crop Added Successfully",
            crop_id: result.insertId,
            image: cropData.image
        });
    });
};

// ==========================================
// PRE-VERIFY CROP IMAGE
// POST /api/crops/verify-image
// ==========================================
exports.verifyCropImageEndpoint = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image file to verify."
            });
        }

        const cropName = req.body.crop_name || "";
        const verification = await verifyCropImage(
            req.file.path,
            cropName,
            req.file.originalname
        );

        // Delete temporary verification file
        try { fs.unlinkSync(req.file.path); } catch (e) {}

        return res.json({
            success: true,
            ...verification
        });
    } catch (error) {
        if (req.file) {
            try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(500).json({
            success: false,
            message: "Failed to verify image: " + error.message
        });
    }
};

// ==========================================
// GET ALL CROPS OF LOGGED-IN FARMER
// GET /api/crops
// ==========================================
exports.getAllCrops = (req, res) => {
    const farmerId = req.user.user_id;

    cropModel.getAllCrops(farmerId, (err, result) => {
        if (err) {
            console.error("Get Crops Error:", err);
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        res.status(200).json({
            success: true,
            data: result
        });
    });
};

// ==========================================
// GET CROP BY ID
// GET /api/crops/:id
// ==========================================
exports.getCropById = (req, res) => {
    const farmerId = req.user.user_id;
    const cropId = req.params.id;

    cropModel.getCropById(cropId, farmerId, (err, result) => {
        if (err) {
            console.error("Get Crop Error:", err);
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (result.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Crop Not Found"
            });
        }

        res.status(200).json({
            success: true,
            data: result[0]
        });
    });
};

// ==========================================
// UPDATE CROP
// PUT /api/crops/:id
// ==========================================
exports.updateCrop = async (req, res) => {
    const farmerId = req.user.user_id;
    const cropId = req.params.id;
    const body = req.body || {};

    const cropData = {
        crop_name: body.crop_name ? String(body.crop_name).trim() : "",
        category: body.category ? String(body.category).trim() : "",
        quantity: body.quantity,
        unit: body.unit,
        price: body.price,
        description: body.description || null
    };

    // Number validation
    if (cropData.quantity !== undefined && cropData.price !== undefined) {
        const numberError = validateCropNumbers(cropData.quantity, cropData.price);
        if (numberError) {
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(400).json({
                success: false,
                message: numberError
            });
        }
    }

    // New image verification if provided
    if (req.file) {
        try {
            const verification = await verifyCropImage(
                req.file.path,
                cropData.crop_name,
                req.file.originalname
            );

            if (!verification.valid) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
                return res.status(400).json({
                    success: false,
                    isMismatch: true,
                    message: verification.message,
                    detected: verification.detected,
                    expected: verification.expected
                });
            }
        } catch (verErr) {
            console.error("Crop image verification error on update:", verErr);
        }

        cropData.image = `/uploads/crops/${req.file.filename}`;
    }

    // Description mismatch check
    if (cropData.description) {
        const descError = validateCropDescription(cropData.crop_name, cropData.description);
        if (descError) {
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(400).json({
                success: false,
                message: descError
            });
        }
    }

    cropModel.updateCrop(cropId, farmerId, cropData, (err, result) => {
        if (err) {
            console.error("Update Crop Error:", err);
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (result.affectedRows === 0) {
            if (req.file) {
                try { fs.unlinkSync(req.file.path); } catch (e) {}
            }
            return res.status(404).json({
                success: false,
                message: "Crop Not Found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Crop Updated Successfully",
            image: cropData.image || null
        });
    });
};

// ==========================================
// DELETE CROP
// DELETE /api/crops/:id
// ==========================================
exports.deleteCrop = (req, res) => {
    const farmerId = req.user.user_id;
    const cropId = req.params.id;

    cropModel.deleteCrop(cropId, farmerId, (err, result) => {
        if (err) {
            console.error("Delete Crop Error:", err);
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Crop Not Found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Crop Deleted Successfully"
        });
    });
};
