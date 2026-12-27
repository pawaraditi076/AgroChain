const addressModel = require("../models/addressModel");
const { validateIndianAddress, fetchPostalPincode } = require("../utils/indianAddressValidator");

// ==========================================
// GET SAVED ADDRESS
// ==========================================
exports.getAddress = (req, res) => {
    const buyerId = req.user.user_id;

    addressModel.getAddress(buyerId, (err, result) => {
        if (err) {
            console.error("Get Address Error:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to fetch saved address"
            });
        }

        if (result.length === 0) {
            return res.status(200).json({
                success: true,
                exists: false,
                data: null
            });
        }

        res.status(200).json({
            success: true,
            exists: true,
            data: result[0]
        });
    });
};

// ==========================================
// LOOKUP PINCODE
// GET /api/address/lookup/:pincode
// ==========================================
exports.lookupPincode = async (req, res) => {
    const { pincode } = req.params;
    if (!/^[1-9][0-9]{5}$/.test(String(pincode).trim())) {
        return res.status(400).json({
            success: false,
            message: "Pincode must be exactly 6 digits and start with digits 1-9."
        });
    }

    const result = await fetchPostalPincode(pincode);
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: `PIN code ${pincode} was not found in the official Indian postal registry.`
        });
    }

    return res.status(200).json({
        success: true,
        data: result
    });
};

// ==========================================
// SAVE ADDRESS
// POST /api/address
// ==========================================
exports.saveAddress = async (req, res) => {
    const buyerId = req.user.user_id;

    const {
        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode,
        delivery_instructions
    } = req.body || {};

    // Validation
    if (
        !delivery_name ||
        !delivery_phone ||
        !delivery_address ||
        !delivery_village ||
        !delivery_taluka ||
        !delivery_district ||
        !delivery_state ||
        !delivery_pincode
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide all required address details."
        });
    }

    // Phone
    if (!/^[0-9]{10}$/.test(delivery_phone)) {
        return res.status(400).json({
            success: false,
            message: "Phone number must contain exactly 10 digits."
        });
    }

    // PIN code & Indian Address Geocoding Verification
    const addressValidation = await validateIndianAddress({
        delivery_state,
        delivery_district,
        delivery_pincode
    });

    if (!addressValidation.valid) {
        return res.status(400).json({
            success: false,
            message: addressValidation.message
        });
    }

    // Check existing address
    addressModel.getAddress(buyerId, (err, result) => {
        if (err) {
            console.error("Check Address Error:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to check saved address"
            });
        }

        // Update existing
        if (result.length > 0) {
            addressModel.updateAddress(buyerId, req.body, (updateErr) => {
                if (updateErr) {
                    console.error("Update Address Error:", updateErr);
                    return res.status(500).json({
                        success: false,
                        message: "Failed to update address"
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: "Address updated successfully"
                });
            });
        }
        // Create new
        else {
            addressModel.createAddress(buyerId, req.body, (createErr, createResult) => {
                if (createErr) {
                    console.error("Save Address Error:", createErr);
                    return res.status(500).json({
                        success: false,
                        message: "Failed to save address"
                    });
                }

                return res.status(201).json({
                    success: true,
                    message: "Address saved successfully",
                    address_id: createResult.insertId
                });
            });
        }
    });
};

// ==========================================
// UPDATE ADDRESS
// PUT /api/address
// ==========================================
exports.updateAddress = async (req, res) => {
    const buyerId = req.user.user_id;

    const {
        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode
    } = req.body || {};

    if (
        !delivery_name ||
        !delivery_phone ||
        !delivery_address ||
        !delivery_village ||
        !delivery_taluka ||
        !delivery_district ||
        !delivery_state ||
        !delivery_pincode
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide all required address details."
        });
    }

    // PIN code & Indian Address Geocoding Verification
    const addressValidation = await validateIndianAddress({
        delivery_state,
        delivery_district,
        delivery_pincode
    });

    if (!addressValidation.valid) {
        return res.status(400).json({
            success: false,
            message: addressValidation.message
        });
    }

    addressModel.updateAddress(buyerId, req.body, (err, result) => {
        if (err) {
            console.error("Update Address Error:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to update address"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Saved address not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Address updated successfully"
        });
    });
};
