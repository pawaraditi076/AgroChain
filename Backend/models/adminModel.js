const db = require("../config/db");

// ==========================================
// GET ADMIN DASHBOARD STATISTICS
// ==========================================

exports.getDashboardStats = (callback) => {

    const sql = `
        SELECT

            (
                SELECT COUNT(*)
                FROM users
                WHERE role = 'farmer'
            ) AS totalFarmers,

            (
                SELECT COUNT(*)
                FROM users
                WHERE role = 'buyer'
            ) AS totalBuyers,

            (
                SELECT COUNT(*)
                FROM crops
            ) AS totalCrops,

            (
                SELECT COUNT(*)
                FROM orders
            ) AS totalOrders,

            (
                SELECT COALESCE(SUM(total_amount), 0)
                FROM orders
                WHERE status = 'completed'
            ) AS platformSales,

            (
                SELECT COALESCE(AVG(rating), 0)
                FROM ratings
            ) AS averageRating
    `;

    db.query(sql, callback);
};
// ==========================================
// GET ALL FARMERS
// ==========================================

exports.getFarmers = (callback) => {

    const sql = `
        SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at,

            COUNT(c.crop_id) AS crop_count

        FROM users u

        LEFT JOIN crops c
            ON u.user_id = c.farmer_id

        WHERE u.role = 'farmer'

        GROUP BY
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at

        ORDER BY u.created_at DESC
    `;

    db.query(
        sql,
        callback
    );

};
// ==========================================
// GET FARMER BY ID WITH CROP LISTINGS
// ==========================================

exports.getFarmerById = (farmerId, callback) => {

    const farmerSql = `
        SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at,

            COUNT(c.crop_id) AS crop_count

        FROM users u

        LEFT JOIN crops c
            ON u.user_id = c.farmer_id

        WHERE u.user_id = ?
        AND u.role = 'farmer'

        GROUP BY
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at
    `;


    const cropSql = `
        SELECT
            crop_id,
            farmer_id,
            crop_name,
            category,
            quantity,
            unit,
            price,
            description,
            image,
            status,
            created_at,
            updated_at

        FROM crops

        WHERE farmer_id = ?

        ORDER BY created_at DESC
    `;


    // ==========================================
    // GET FARMER
    // ==========================================

    db.query(
        farmerSql,
        [farmerId],
        (err, farmerResult) => {

            if (err) {

                return callback(
                    err
                );

            }


            if (
                farmerResult.length === 0
            ) {

                return callback(
                    null,
                    null
                );

            }


            // ==================================
            // GET CROPS
            // ==================================

            db.query(
                cropSql,
                [farmerId],
                (cropErr, cropResult) => {

                    if (cropErr) {

                        return callback(
                            cropErr
                        );

                    }


                    // ==================================
                    // COMBINE DATA
                    // ==================================

                    const data = {

                        farmer:
                            farmerResult[0],

                        crops:
                            cropResult

                    };


                    return callback(
                        null,
                        data
                    );

                }
            );

        }
    );

};
// ==========================================
// GET ALL CROP LISTINGS
// ==========================================

exports.getAllCropListings = (callback) => {

    const sql = `

        SELECT

            c.crop_id,
            c.farmer_id,
            c.crop_name,
            c.category,
            c.quantity,
            c.unit,
            c.price,
            c.description,
            c.image,
            c.status,
            c.created_at,
            c.updated_at,

            u.full_name AS farmer_name,
            u.email AS farmer_email,
            u.phone AS farmer_phone,
            u.village AS village

        FROM crops c

        LEFT JOIN users u
            ON c.farmer_id = u.user_id

        ORDER BY
            c.created_at DESC

    `;


    db.query(
        sql,
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};
// ==========================================
// GET ALL BUYERS
// ==========================================

exports.getBuyers = (callback) => {

    const sql = `
        SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at,

            COUNT(DISTINCT o.order_id) AS order_count

        FROM users u

        LEFT JOIN orders o
            ON u.user_id = o.buyer_id

        WHERE u.role = 'buyer'

        GROUP BY
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at

        ORDER BY u.created_at DESC
    `;

    db.query(
        sql,
        callback
    );

};
// ==========================================
// GET BUYER BY ID
// WITH ADDRESS + ORDER HISTORY
// ==========================================

exports.getBuyerById = (buyerId, callback) => {

    const buyerSql = `
        SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.village,
            u.created_at

        FROM users u

        WHERE u.user_id = ?
        AND u.role = 'buyer'

        LIMIT 1
    `;


    const addressSql = `
        SELECT
            address_id,
            buyer_id,
            delivery_name,
            delivery_phone,
            delivery_address,
            delivery_village,
            delivery_taluka,
            delivery_district,
            delivery_state,
            delivery_pincode,
            delivery_instructions,
            created_at,
            updated_at

        FROM buyer_addresses

        WHERE buyer_id = ?

        LIMIT 1
    `;


    const ordersSql = `
        SELECT
            o.order_id,
            o.crop_id,
            o.farmer_id,
            o.quantity,
            o.price_per_unit,
            o.total_amount,
            o.status,
            o.order_date,
            o.updated_at,

            c.crop_name,
            c.unit,

            f.full_name AS farmer_name

        FROM orders o

        LEFT JOIN crops c
            ON o.crop_id = c.crop_id

        LEFT JOIN users f
            ON o.farmer_id = f.user_id

        WHERE o.buyer_id = ?

        ORDER BY o.order_date DESC
    `;


    // ==========================================
    // GET BUYER
    // ==========================================

    db.query(
        buyerSql,
        [buyerId],
        (buyerErr, buyerResult) => {

            if (buyerErr) {

                return callback(
                    buyerErr
                );

            }


            if (
                buyerResult.length === 0
            ) {

                return callback(
                    null,
                    null
                );

            }


            // ==================================
            // GET ADDRESS
            // ==================================

            db.query(
                addressSql,
                [buyerId],
                (addressErr, addressResult) => {

                    if (addressErr) {

                        return callback(
                            addressErr
                        );

                    }


                    // ==================================
                    // GET ORDERS
                    // ==================================

                    db.query(
                        ordersSql,
                        [buyerId],
                        (ordersErr, ordersResult) => {

                            if (ordersErr) {

                                return callback(
                                    ordersErr
                                );

                            }


                            // ==================================
                            // COMBINE
                            // ==================================

                            const data = {

                                buyer:
                                    buyerResult[0],

                                address:
                                    addressResult.length > 0
                                        ? addressResult[0]
                                        : null,

                                orders:
                                    ordersResult,

                                order_count:
                                    ordersResult.length

                            };


                            return callback(
                                null,
                                data
                            );

                        }
                    );

                }
            );

        }
    );

};
// ==========================================
// GET ADMIN ANALYTICS
// ==========================================

exports.getAnalytics = (callback) => {

    const sql = `
        SELECT

            (SELECT COUNT(*)
             FROM users
             WHERE role = 'farmer')
             AS totalFarmers,

            (SELECT COUNT(*)
             FROM users
             WHERE role = 'buyer')
             AS totalBuyers,

            (SELECT COUNT(*)
             FROM crops)
             AS totalCrops,

            (SELECT COUNT(*)
             FROM orders)
             AS totalOrders,

            (SELECT COUNT(*)
             FROM orders
             WHERE status = 'completed')
             AS completedOrders,

            (SELECT COUNT(*)
             FROM orders
             WHERE status = 'pending')
             AS pendingOrders,

            (SELECT COUNT(*)
             FROM orders
             WHERE status = 'accepted')
             AS acceptedOrders,

            (SELECT COUNT(*)
             FROM orders
             WHERE status = 'rejected')
             AS rejectedOrders,

            (SELECT COUNT(*)
             FROM orders
             WHERE status = 'cancelled')
             AS cancelledOrders,

            (SELECT COALESCE(SUM(total_amount), 0)
             FROM orders
             WHERE status = 'completed')
             AS platformSales,

            (SELECT COALESCE(AVG(rating), 0)
             FROM ratings)
             AS averageRating

    `;


    db.query(
        sql,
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
// GET RECENT PLATFORM ACTIVITY
// ==========================================

exports.getRecentActivity = (callback) => {

    const sql = `

        SELECT
            'order' AS activity_type,
            o.order_id AS reference_id,
            CONCAT(
                'New order #',
                o.order_id,
                ' placed'
            ) AS title,
            CONCAT(
                'Order amount: ₹',
                o.total_amount
            ) AS message,
            o.order_date AS activity_date

        FROM orders o


        UNION ALL


        SELECT
            'farmer' AS activity_type,
            u.user_id AS reference_id,
            'New farmer registered' AS title,
            CONCAT(
                u.full_name,
                ' joined SmartFarm'
            ) AS message,
            u.created_at AS activity_date

        FROM users u

        WHERE u.role = 'farmer'


        UNION ALL


        SELECT
            'buyer' AS activity_type,
            u.user_id AS reference_id,
            'New buyer registered' AS title,
            CONCAT(
                u.full_name,
                ' joined SmartFarm'
            ) AS message,
            u.created_at AS activity_date

        FROM users u

        WHERE u.role = 'buyer'


        UNION ALL


        SELECT
            'crop' AS activity_type,
            c.crop_id AS reference_id,
            'New crop listed' AS title,
            CONCAT(
                c.crop_name,
                ' listed by farmer'
            ) AS message,
            c.created_at AS activity_date

        FROM crops c


        UNION ALL


        SELECT
            'rating' AS activity_type,
            r.rating_id AS reference_id,
            'New rating submitted' AS title,
            CONCAT(
                'Rating: ',
                r.rating,
                '/5'
            ) AS message,
            r.created_at AS activity_date

        FROM ratings r


        ORDER BY activity_date DESC

        LIMIT 10

    `;


    db.query(
        sql,
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};
// ==========================================
// GOVERNMENT SCHEMES
// ==========================================


// ==========================================
// GET ALL GOVERNMENT SCHEMES
// ==========================================

exports.getGovernmentSchemes = (callback) => {

    const sql = `

        SELECT

            scheme_id,
            scheme_name,
            state_name,
            category,
            application_mode,
            description,
            benefits,
            eligibility,
            required_documents,
            official_link,
            status,
            last_updated,
            created_at,
            updated_at

        FROM government_schemes

        ORDER BY
            created_at DESC

    `;


    db.query(
        sql,
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};



// ==========================================
// ADD GOVERNMENT SCHEME
// ==========================================

exports.addGovernmentScheme = (
    schemeData,
    callback
) => {

    const sql = `

        INSERT INTO government_schemes

        (
            scheme_name,
            state_name,
            category,
            application_mode,
            description,
            benefits,
            eligibility,
            required_documents,
            official_link,
            status,
            last_updated
        )

        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

    `;


    const values = [

        schemeData.scheme_name,

        schemeData.state_name,

        schemeData.category,

        schemeData.application_mode,

        schemeData.description || null,

        schemeData.benefits || null,

        schemeData.eligibility || null,

        schemeData.required_documents || null,

        schemeData.official_link || null,

        schemeData.status || "Active",

        schemeData.last_updated || null

    ];


    db.query(
        sql,
        values,
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};

// ==========================================
// GET GOVERNMENT SCHEME BY ID
// ==========================================

exports.getGovernmentSchemeById = (
    schemeId,
    callback
) => {

    const sql = `

        SELECT

            scheme_id,
            scheme_name,
            state_name,
            category,
            application_mode,
            description,
            benefits,
            eligibility,
            required_documents,
            official_link,
            status,
            last_updated,
            created_at,
            updated_at

        FROM government_schemes

        WHERE scheme_id = ?

        LIMIT 1

    `;


    db.query(
        sql,
        [schemeId],
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};

// ==========================================
// UPDATE GOVERNMENT SCHEME
// ==========================================

exports.updateGovernmentScheme = (
    schemeId,
    schemeData,
    callback
) => {

    const sql = `

        UPDATE government_schemes

        SET

            scheme_name = ?,

            state_name = ?,

            category = ?,

            application_mode = ?,

            description = ?,

            benefits = ?,

            eligibility = ?,

            required_documents = ?,

            official_link = ?,

            status = ?,

            last_updated = ?

        WHERE scheme_id = ?

    `;


    const values = [

        schemeData.scheme_name,

        schemeData.state_name,

        schemeData.category,

        schemeData.application_mode,

        schemeData.description || null,

        schemeData.benefits || null,

        schemeData.eligibility || null,

        schemeData.required_documents || null,

        schemeData.official_link || null,

        schemeData.status || "Active",

        schemeData.last_updated || null,

        schemeId

    ];


    db.query(
        sql,
        values,
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};



// ==========================================
// DELETE GOVERNMENT SCHEME
// ==========================================

exports.deleteGovernmentScheme = (
    schemeId,
    callback
) => {

    const sql = `

        DELETE FROM government_schemes

        WHERE scheme_id = ?

    `;


    db.query(
        sql,
        [schemeId],
        (err, result) => {

            if (err) {

                return callback(
                    err
                );

            }


            callback(
                null,
                result
            );

        }
    );

};


// ==========================================
// UPSERT GOVERNMENT SCHEME (SELENIUM AI EXTRACTION)
// ==========================================
exports.upsertGovernmentScheme = (scheme, callback) => {
    const checkSql = `
        SELECT scheme_id FROM government_schemes
        WHERE scheme_name = ? AND state_name = ?
        LIMIT 1
    `;

    db.query(checkSql, [scheme.scheme_name, scheme.state_name], (err, rows) => {
        if (err) return callback(err);

        if (rows && rows.length > 0) {
            const updateSql = `
                UPDATE government_schemes
                SET category = ?,
                    application_mode = ?,
                    description = ?,
                    benefits = ?,
                    eligibility = ?,
                    required_documents = ?,
                    official_link = ?,
                    status = 'Active',
                    last_updated = CURRENT_DATE()
                WHERE scheme_id = ?
            `;
            db.query(
                updateSql,
                [
                    scheme.category || "General",
                    scheme.application_mode || "Online",
                    scheme.description,
                    scheme.benefits,
                    scheme.eligibility,
                    scheme.required_documents,
                    scheme.official_link,
                    rows[0].scheme_id
                ],
                (uErr, uRes) => {
                    if (uErr) return callback(uErr);
                    return callback(null, { action: "updated", scheme_id: rows[0].scheme_id });
                }
            );
        } else {
            const insertSql = `
                INSERT INTO government_schemes (
                    scheme_name,
                    state_name,
                    category,
                    application_mode,
                    description,
                    benefits,
                    eligibility,
                    required_documents,
                    official_link,
                    status,
                    last_updated
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', CURRENT_DATE())
            `;
            db.query(
                insertSql,
                [
                    scheme.scheme_name,
                    scheme.state_name,
                    scheme.category || "General",
                    scheme.application_mode || "Online",
                    scheme.description,
                    scheme.benefits,
                    scheme.eligibility,
                    scheme.required_documents,
                    scheme.official_link
                ],
                (iErr, iRes) => {
                    if (iErr) return callback(iErr);
                    return callback(null, { action: "inserted", scheme_id: iRes.insertId });
                }
            );
        }
    });
};
