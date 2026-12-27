const db = require("../config/db");

// Get all active crops from all farmers
exports.getAvailableCrops = (callback) => {

    const sql = `
        SELECT
            c.crop_id,
            c.crop_name,
            c.category,
            c.quantity,
            c.unit,
            c.price,
            c.description,
            c.image,
            c.status,
            c.created_at,

            u.user_id AS farmer_id,
            u.full_name AS farmer_name

        FROM crops c

        INNER JOIN users u
            ON c.farmer_id = u.user_id

        WHERE c.status = 'active'
          AND u.role = 'farmer'

        ORDER BY c.created_at DESC
    `;

    db.query(sql, callback);
};