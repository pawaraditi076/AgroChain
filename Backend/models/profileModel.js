const db = require("../config/db");


// ==========================================
// GET PROFILE
// ==========================================

exports.getProfile = (userId, callback) => {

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
    `;

    db.query(
        sql,
        [userId],
        callback
    );
};


// ==========================================
// UPDATE PROFILE
// ==========================================

exports.updateProfile = (
    userId,
    data,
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
    `;

    const values = [

        data.full_name,

        data.phone || null,

        data.address || null,

        data.village || null,

        userId

    ];

    db.query(
        sql,
        values,
        callback
    );
};