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
            upi_id,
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
    const hasUpiField = Object.prototype.hasOwnProperty.call(data, "upi_id");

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
        `
        : `
            UPDATE users
            SET
                full_name = ?,
                phone = ?,
                address = ?,
                village = ?
            WHERE user_id = ?
        `;

    const values = hasUpiField
        ? [
            data.full_name,
            data.phone || null,
            data.upi_id || null,
            data.address || null,
            data.village || null,
            userId
        ]
        : [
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