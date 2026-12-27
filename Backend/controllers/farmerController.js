const farmerModel = require("../models/farmerModel");
const { isValidUpiId, normalizeUpiId } = require("../utils/upiHelper");


// ==========================================
// GET FARMER PROFILE
// GET /api/farmer/profile
// ==========================================

exports.getFarmerProfile = (req, res) => {

    // Get logged-in user's ID from JWT

    const userId = req.user.user_id;


    farmerModel.getFarmerProfile(
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Farmer Profile Error:",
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

                    message: "Farmer not found"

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
// UPDATE FARMER PROFILE
// PUT /api/farmer/profile
// ==========================================

exports.updateFarmerProfile = (req, res) => {

    // Get logged-in user's ID from JWT

    const userId = req.user.user_id;


    const farmerData = {

        full_name: req.body.full_name,

        phone: req.body.phone,

        address: req.body.address,

        village: req.body.village

    };

    if (Object.prototype.hasOwnProperty.call(req.body || {}, "upi_id")) {
        const cleanUpi = req.body.upi_id ? normalizeUpiId(String(req.body.upi_id)) : "";
        if (cleanUpi && !isValidUpiId(cleanUpi)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid UPI ID (e.g. name@okaxis or mobile@ybl). A mobile number alone is not a valid UPI ID."
            });
        }
        farmerData.upi_id = cleanUpi || null;
    }


    // Validation

    if (!farmerData.full_name) {

        return res.status(400).json({

            success: false,

            message: "Full name is required"

        });

    }


    farmerModel.updateFarmerProfile(
        userId,
        farmerData,
        (err, result) => {

            if (err) {

                console.error(
                    "Update Farmer Profile Error:",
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

                    message: "Farmer not found"

                });

            }


            res.status(200).json({

                success: true,

                message:
                    "Farmer Profile Updated Successfully"

            });

        }
    );
};