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

    const sql = `
        UPDATE users
        SET
            full_name = ?,
            phone = ?,
            address = ?,
            village = ?
        WHERE user_id = ?
        AND role = 'farmer'
    `;

    const values = [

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