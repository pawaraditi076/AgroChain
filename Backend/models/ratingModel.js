const db = require("../config/db");

// ==========================================
// ADD RATING
// ==========================================

exports.addRating = (data, callback) => {

    const {
        order_id,
        buyer_id,
        farmer_id,
        rating,
        review
    } = data;

    const sql = `
        INSERT INTO ratings
        (
            order_id,
            buyer_id,
            farmer_id,
            rating,
            review
        )
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            order_id,
            buyer_id,
            farmer_id,
            rating,
            review || null
        ],
        callback
    );
};


// ==========================================
// GET FARMER RATING SUMMARY
// ==========================================

exports.getFarmerRatingSummary = (
    farmerId,
    callback
) => {

    const sql = `
        SELECT
            COALESCE(
                ROUND(AVG(rating), 1),
                0
            ) AS average_rating,

            COUNT(*) AS total_ratings

        FROM ratings

        WHERE farmer_id = ?
    `;

    db.query(
        sql,
        [farmerId],
        callback
    );
};


// ==========================================
// GET FARMER REVIEWS
// ==========================================

exports.getFarmerReviews = (
    farmerId,
    callback
) => {

    const sql = `

        SELECT

            r.rating_id,
            r.order_id,
            r.rating,
            r.review,
            r.created_at,

            u.full_name AS buyer_name,

            c.crop_name

        FROM ratings r

        LEFT JOIN users u
            ON r.buyer_id = u.user_id

        LEFT JOIN orders o
            ON r.order_id = o.order_id

        LEFT JOIN crops c
            ON o.crop_id = c.crop_id

        WHERE r.farmer_id = ?

        ORDER BY
            r.created_at DESC

    `;

    db.query(
        sql,
        [farmerId],
        callback
    );
};


// ==========================================
// GET RATING BY ORDER
// ==========================================

exports.getRatingByOrder = (
    orderId,
    callback
) => {

    const sql = `

        SELECT

            r.rating_id,
            r.order_id,
            r.buyer_id,
            r.farmer_id,
            r.rating,
            r.review,
            r.created_at

        FROM ratings r

        WHERE r.order_id = ?

        LIMIT 1

    `;

    db.query(
        sql,
        [orderId],
        callback
    );
};
// ==========================================
// GET FARMER RATING SUMMARY BY FARMER ID
// ==========================================

exports.getFarmerRatingSummary = (
    farmerId,
    callback
) => {

    const sql = `

        SELECT

            COALESCE(
                ROUND(
                    AVG(rating),
                    1
                ),
                0
            ) AS average_rating,

            COUNT(*) AS total_ratings

        FROM ratings

        WHERE farmer_id = ?

    `;


    db.query(
        sql,
        [farmerId],
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result[0]
            );

        }
    );

};
// ==========================================
// GET REVIEWS FOR PARTICULAR FARMER
// ==========================================

exports.getFarmerReviewsById = (
    farmerId,
    callback
) => {

    const sql = `
        SELECT
            r.rating_id,
            r.order_id,
            r.buyer_id,
            r.farmer_id,
            r.rating,
            r.review,
            r.created_at,

            u.full_name AS buyer_name,

            c.crop_name

        FROM ratings r

        LEFT JOIN users u
            ON r.buyer_id = u.user_id

        LEFT JOIN orders o
            ON r.order_id = o.order_id

        LEFT JOIN crops c
            ON o.crop_id = c.crop_id

        WHERE r.farmer_id = ?

        ORDER BY r.created_at DESC
    `;

    db.query(
        sql,
        [farmerId],
        (err, result) => {

            if (err) {

                console.error(
                    "Get Farmer Reviews By ID Error:",
                    err
                );

                return callback(
                    err,
                    null
                );
            }

            callback(
                null,
                result
            );

        }
    );

};