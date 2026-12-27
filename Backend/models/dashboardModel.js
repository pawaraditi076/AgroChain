const db = require("../config/db");


// ==========================================
// FARMER DASHBOARD
// ==========================================

exports.getFarmerDashboard = (farmerId, callback) => {

    const sql = `

        SELECT

            /* ACTIVE LISTINGS */
            (
                SELECT COUNT(*)
                FROM crops
                WHERE farmer_id = ?
                AND status = 'active'
            ) AS activeListings,


            /* TOTAL SALES */
            (
                SELECT COALESCE(
                    SUM(total_amount),
                    0
                )
                FROM orders
                WHERE farmer_id = ?
                AND status = 'completed'
            ) AS totalSales,


            /* UNIQUE BUYERS */
            (
                SELECT COUNT(
                    DISTINCT buyer_id
                )
                FROM orders
                WHERE farmer_id = ?
            ) AS buyerInquiries,


            /* AVERAGE RATING */
            (
                SELECT COALESCE(
                    AVG(rating),
                    0
                )
                FROM ratings
                WHERE farmer_id = ?
            ) AS rating

    `;


    db.query(
        sql,
        [
            farmerId,
            farmerId,
            farmerId,
            farmerId
        ],
        (err, result) => {

            if (err) {

                console.error(
                    "Farmer Dashboard Model Error:",
                    err
                );

                return callback(
                    err,
                    null
                );

            }


            callback(
                null,
                result[0]
            );

        }
    );

};