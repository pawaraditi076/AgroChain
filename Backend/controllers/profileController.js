const profileModel =
    require("../models/profileModel");
const { isValidUpiId, normalizeUpiId } = require("../utils/upiHelper");


// ==========================================
// GET PROFILE
// ==========================================

exports.getProfile = (req, res) => {

    const userId = req.user.user_id;


    profileModel.getProfile(
        userId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Profile Error:",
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

                    message: "Profile not found"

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
// UPDATE PROFILE
// ==========================================

exports.updateProfile = (req, res) => {

    const userId = req.user.user_id;


    const data = {

        full_name:
            req.body.full_name,

        phone:
            req.body.phone,

        address:
            req.body.address,

        village:
            req.body.village

    };

    if (Object.prototype.hasOwnProperty.call(req.body || {}, "upi_id")) {
        const rawUpi = req.body.upi_id;
        const cleanUpi = rawUpi ? normalizeUpiId(String(rawUpi)) : "";

        if (cleanUpi && !isValidUpiId(cleanUpi)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid UPI ID (e.g. name@okaxis or mobile@ybl). A mobile number alone is not a valid UPI ID."
            });
        }

        data.upi_id = cleanUpi || null;
    }


    if (!data.full_name) {

        return res.status(400).json({

            success: false,

            message: "Full name is required"

        });

    }


    profileModel.updateProfile(
        userId,
        data,
        (err, result) => {

            if (err) {

                console.error(
                    "Update Profile Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message: err.message

                });

            }


            res.status(200).json({

                success: true,

                message:
                    "Profile Updated Successfully"

            });

        }
    );
};