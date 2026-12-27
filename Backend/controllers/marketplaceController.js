const marketplaceModel = require("../models/marketplaceModel");


// Get Available Crops
exports.getAvailableCrops = (req, res) => {

    marketplaceModel.getAvailableCrops((err, result) => {

        if (err) {

            console.error("Marketplace Error:", err);

            return res.status(500).json({
                success: false,
                message: err.message
            });

        }

        res.status(200).json({
            success: true,
            count: result.length,
            data: result
        });

    });

};