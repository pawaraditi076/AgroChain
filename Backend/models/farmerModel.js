const db = require("../config/db");


// ==========================================
// GET FARMER PROFILE
// ==========================================

exports.getFarmerProfile = (userId, callback) => {

    const sql = `
        SELECT
            user_id,
            full_name,
            email,
            phone,
            upi_id,
            address,
            village,
            role,
            created_at,
            updated_at
        FROM users
        WHERE user_id = ?
        AND role = 'farmer'
    `;

    db.query(
        sql,
        [userId],
        callback
    );
};


// ==========================================
// UPDATE FARMER PROFILE
// ==========================================

exports.updateFarmerProfile = (
    userId,
    farmerData,
    callback
) => {
    const hasUpiField = Object.prototype.hasOwnProperty.call(farmerData, "upi_id");

    const sql = hasUpiField
        ? `
            UPDATE users
            SET
                full_name = ?,
                phone = ?,
                upi_id = ?,
                address = ?,
                village = ?
            WHERE user_id = ?
            AND role = 'farmer'
        `
        : `
            UPDATE users
            SET
                full_name = ?,
                phone = ?,
                address = ?,
                village = ?
            WHERE user_id = ?
            AND role = 'farmer'
        `;

    const values = hasUpiField
        ? [
            farmerData.full_name,
            farmerData.phone || null,
            farmerData.upi_id || null,
            farmerData.address || null,
            farmerData.village || null,
            userId
        ]
        : [
            farmerData.full_name,
            farmerData.phone || null,
            farmerData.address || null,
            farmerData.village || null,
            userId
        ];

    db.query(
        sql,
        values,
        callback
    );
};