const db = require("../config/db");

exports.getDashboard = (farmerId, callback) => {

    const sql = `
        SELECT

            (
                SELECT COUNT(*)
                FROM crops
                WHERE farmer_id = ?
                AND status = 'active'
            ) AS activeListings,

            (
                SELECT COALESCE(SUM(price * quantity), 0)
                FROM crops
                WHERE farmer_id = ?
                AND status = 'sold'
            ) AS totalSales,

            0 AS buyerInquiries,

            0 AS rating
    `;

    db.query(
        sql,
        [farmerId, farmerId],
        (err, result) => {

            if (err) {
                return callback(err, null);
            }

            callback(null, result[0]);
        }
    );
};