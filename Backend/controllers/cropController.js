const cropModel = require("../models/cropModel");



exports.addCrop = (req, res) => {

    const farmerId = req.user.user_id;

    const cropData = {

        farmer_id: farmerId,

        crop_name: req.body.crop_name,

        category: req.body.category,

        quantity: req.body.quantity,

        unit: req.body.unit,

        price: req.body.price,

        description: req.body.description || null,

        image: req.body.image || null

    };


    // Basic validation

    if (
        !cropData.crop_name ||
        !cropData.category ||
        !cropData.quantity ||
        !cropData.price
    ) {

        return res.status(400).json({

            success: false,

            message:
                "Crop name, category, quantity and price are required"

        });

    }


    cropModel.addCrop(cropData, (err, result) => {

        if (err) {

            console.error("Add Crop Error:", err);

            return res.status(500).json({

                success: false,

                message: err.message

            });

        }


        res.status(201).json({

            success: true,

            message: "Crop Added Successfully",

            crop_id: result.insertId

        });

    });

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


    cropModel.getCropById(
        cropId,
        farmerId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Crop Error:",
                    err
                );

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

        }
    );

};



// ==========================================
// UPDATE CROP
// PUT /api/crops/:id
// ==========================================

exports.updateCrop = (req, res) => {

    const farmerId = req.user.user_id;

    const cropId = req.params.id;


    const cropData = {

        crop_name: req.body.crop_name,

        category: req.body.category,

        quantity: req.body.quantity,

        unit: req.body.unit,

        price: req.body.price,

        description: req.body.description || null,

        image: req.body.image || null

    };


    cropModel.updateCrop(
        cropId,
        farmerId,
        cropData,
        (err, result) => {

            if (err) {

                console.error(
                    "Update Crop Error:",
                    err
                );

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

                message:
                    "Crop Updated Successfully"

            });

        }
    );

};



// ==========================================
// DELETE CROP
// DELETE /api/crops/:id
// ==========================================

exports.deleteCrop = (req, res) => {

    const farmerId = req.user.user_id;

    const cropId = req.params.id;


    cropModel.deleteCrop(
        cropId,
        farmerId,
        (err, result) => {

            if (err) {

                console.error(
                    "Delete Crop Error:",
                    err
                );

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

                message:
                    "Crop Deleted Successfully"

            });

        }
    );

};