const ratingModel =
    require("../models/ratingModel");

const notificationModel =
    require("../models/notificationModel");


// ==========================================
// ADD RATING
// ==========================================

exports.addRating = (req, res) => {

    const buyerId =
        req.user.user_id;

    const {
        order_id,
        crop_id,
        farmer_id,
        rating,
        review
    } = req.body || {};

    console.log("Rating Body:", req.body);

    // ======================================
    // VALIDATION
    // ======================================

    if ((!order_id && !crop_id) || rating === undefined || rating === null) {
        return res.status(400).json({
            success: false,
            message: "order_id (or crop_id) and rating are required."
        });
    }

    if (
        isNaN(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5
    ) {
        return res.status(400).json({
            success: false,
            message: "Rating must be between 1 and 5."
        });
    }

    // ======================================
    // GET ORDER & CROP DETAILS
    // ======================================

    const db = require("../config/db");

    const orderQuery = order_id
        ? {
            sql: `
                SELECT
                    o.order_id,
                    o.buyer_id,
                    o.farmer_id,
                    o.crop_id,
                    o.status,
                    c.crop_name
                FROM orders o
                INNER JOIN crops c ON o.crop_id = c.crop_id
                WHERE o.order_id = ?
                LIMIT 1
            `,
            params: [order_id]
        }
        : {
            sql: `
                SELECT
                    o.order_id,
                    o.buyer_id,
                    o.farmer_id,
                    o.crop_id,
                    o.status,
                    c.crop_name
                FROM orders o
                INNER JOIN crops c ON o.crop_id = c.crop_id
                WHERE o.buyer_id = ? AND o.crop_id = ?
                ORDER BY (o.status = 'completed') DESC, o.order_id DESC
                LIMIT 1
            `,
            params: [buyerId, crop_id]
        };

    db.query(orderQuery.sql, orderQuery.params, (err, orders) => {
        if (err) {
            console.error("Get Order For Rating Error:", err);
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (!orders || orders.length === 0) {
            return res.status(403).json({
                success: false,
                message: "Feedback validation error: Feedback is permitted only for crops you have actually ordered. You have never placed an order for this crop."
            });
        }

        const order = orders[0];
        const effectiveOrderId = order.order_id;

        // CHECK BUYER
        if (Number(order.buyer_id) !== Number(buyerId)) {
            return res.status(403).json({
                success: false,
                message: "Feedback validation error: You cannot rate an order placed by another user."
            });
        }

        // ORDER MUST BE COMPLETED
        if (order.status !== "completed") {
            return res.status(400).json({
                success: false,
                message: `Feedback validation error: Feedback is permitted only for completed and delivered orders. Your order for '${order.crop_name}' is currently '${order.status}'.`
            });
        }

        // VALIDATE CROP MATCH IF CROP_ID PROVIDED
        if (crop_id && Number(crop_id) !== Number(order.crop_id)) {
            return res.status(400).json({
                success: false,
                message: `Feedback validation error: The selected crop does not match Order #${effectiveOrderId}.`
            });
        }

        // VALIDATE FARMER MATCH IF FARMER_ID PROVIDED
        if (farmer_id && Number(farmer_id) !== Number(order.farmer_id)) {
            return res.status(400).json({
                success: false,
                message: `Feedback validation error: The specified farmer does not match Order #${effectiveOrderId}.`
            });
        }

        // PREVENT DUPLICATE SUBMISSIONS
        const duplicateCheckSql = `SELECT rating_id FROM ratings WHERE order_id = ? LIMIT 1`;
        db.query(duplicateCheckSql, [effectiveOrderId], (dupErr, existingRatings) => {
            if (dupErr) {
                return res.status(500).json({ success: false, message: dupErr.message });
            }

            if (existingRatings && existingRatings.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Feedback validation error: Feedback and rating has already been submitted for this order. Duplicate submissions are not allowed."
                });
            }

            // VALIDATE THAT FEEDBACK MATCHES ACTUAL CROP PURCHASED
            // E.g. If completed order is for tomatoes, review for rice/onion must be rejected
            if (review && String(review).trim()) {
                const revText = String(review).trim().toLowerCase();
                const purchasedCrop = String(order.crop_name || "").toLowerCase();

                const COMMON_CROPS = [
                    { key: "tomato", names: ["tomato", "tomatoes", "tamatar"] },
                    { key: "onion", names: ["onion", "onions", "kanda", "pyaz"] },
                    { key: "potato", names: ["potato", "potatoes", "batata", "aloo"] },
                    { key: "rice", names: ["rice", "chawal", "paddy", "dhan"] },
                    { key: "wheat", names: ["wheat", "gehun"] },
                    { key: "carrot", names: ["carrot", "carrots", "gajar"] },
                    { key: "cabbage", names: ["cabbage", "patta gobhi"] },
                    { key: "cauliflower", names: ["cauliflower", "phool gobhi"] },
                    { key: "apple", names: ["apple", "apples", "seb"] },
                    { key: "banana", names: ["banana", "bananas", "kela"] },
                    { key: "mango", names: ["mango", "mangoes", "aam"] },
                    { key: "cotton", names: ["cotton", "kapas"] },
                    { key: "sugarcane", names: ["sugarcane", "ganna"] },
                    { key: "corn", names: ["corn", "maize", "makka"] }
                ];

                for (const cropGroup of COMMON_CROPS) {
                    const isPurchased = cropGroup.names.some(n => purchasedCrop.includes(n));
                    if (!isPurchased) {
                        for (const badName of cropGroup.names) {
                            const regex = new RegExp(`(?:^|[\\s.,!?;'"])${badName}(?:[\\s.,!?;'"]|$)`, "i");
                            if (regex.test(revText)) {
                                const capPurchased = order.crop_name;
                                const capBad = badName.charAt(0).toUpperCase() + badName.slice(1);
                                return res.status(400).json({
                                    success: false,
                                    message: `Feedback validation error: Your completed order was for '${capPurchased}', but your feedback refers to '${capBad}'. Reviews for crops not included in this order are rejected.`
                                });
                            }
                        }
                    }
                }
            }

            // RATING DATA
            const ratingData = {
                order_id: effectiveOrderId,
                buyer_id: buyerId,
                farmer_id: order.farmer_id,
                rating: Number(rating),
                review: review ? String(review).trim() : null
            };


            // ==================================
            // ADD RATING
            // ==================================

            ratingModel.addRating(

                ratingData,

                (err, result) => {

                    if (err) {

                        console.error(
                            "Add Rating Error:",
                            err
                        );

                        return res.status(500).json({

                            success: false,

                            message:
                                err.message

                        });

                    }


                    // ==================================
                    // CREATE FARMER NOTIFICATION
                    // ==================================

                    const ratingValue =
                        Number(rating);


                    let notificationMessage =
                        `A buyer gave you ${ratingValue}/5 stars for Order #${effectiveOrderId}.`;


                    if (
                        review &&
                        review.trim()
                    ) {

                        notificationMessage +=
                            " A new review has been submitted.";

                    }


                    notificationModel.createNotification(

                        order.farmer_id,

                        order_id,

                        "rating_received",

                        "New Rating Received",

                        notificationMessage,

                        (notificationError) => {

                            if (
                                notificationError
                            ) {

                                // IMPORTANT:
                                // Rating was already saved.
                                // Do not fail the rating response
                                // just because notification failed.

                                console.error(

                                    "Rating Notification Error:",

                                    notificationError

                                );

                            }


                            // ==================================
                            // RESPONSE
                            // ==================================

                            return res.status(201).json({

                                success: true,

                                message:
                                    "Rating Added Successfully",

                                rating_id:
                                    result.insertId,

                                rating:
                                    ratingValue

                            });

                        }

                    );

                }
            );
        });
    });
};



// ==========================================
// GET FARMER RATING SUMMARY
// ==========================================

exports.getFarmerRatingSummary = (
    req,
    res
) => {

    const farmerId =
        req.user.user_id;


    ratingModel.getFarmerRatingSummary(

        farmerId,

        (err, result) => {

            if (err) {

                return res.status(500).json({

                    success: false,

                    message:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                data: {

                    average_rating:
                        Number(
                            result[0]
                                ?.average_rating
                        ) || 0,

                    total_ratings:
                        Number(
                            result[0]
                                ?.total_ratings
                        ) || 0

                }

            });

        }

    );

};



// ==========================================
// GET FARMER REVIEWS
// ==========================================

exports.getFarmerReviews = (
    req,
    res
) => {

    const farmerId =
        req.user.user_id;


    ratingModel.getFarmerReviews(

        farmerId,

        (err, result) => {

            if (err) {

                return res.status(500).json({

                    success: false,

                    message:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                count:
                    result.length,

                data:
                    result

            });

        }

    );

};



// ==========================================
// GET RATING BY ORDER
// ==========================================

exports.getRatingByOrder = (
    req,
    res
) => {

    const orderId =
        req.params.orderId;


    ratingModel.getRatingByOrder(

        orderId,

        (err, result) => {

            if (err) {

                return res.status(500).json({

                    success: false,

                    message:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                rated:
                    result.length > 0,

                data:
                    result.length > 0
                        ? result[0]
                        : null

            });

        }

    );

};



// ==========================================
// GET RATING SUMMARY FOR PARTICULAR FARMER
// ==========================================

exports.getFarmerRatingById = (
    req,
    res
) => {

    const farmerId =
        req.params.farmerId;


    if (!farmerId) {

        return res.status(400).json({

            success: false,

            message:
                "Farmer ID is required"

        });

    }


    ratingModel.getFarmerRatingSummary(

        farmerId,

        (err, result) => {

            if (err) {

                console.error(
                    "Farmer Rating Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                data:
                    result

            });

        }

    );

};



// ==========================================
// GET REVIEWS FOR PARTICULAR FARMER
// ==========================================

exports.getFarmerReviewsById = (
    req,
    res
) => {

    const farmerId =
        req.params.farmerId;


    if (!farmerId) {

        return res.status(400).json({

            success: false,

            message:
                "Farmer ID is required"

        });

    }


    ratingModel.getFarmerReviewsById(

        farmerId,

        (err, result) => {

            if (err) {

                console.error(
                    "Farmer Reviews Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                data:
                    result

            });

        }

    );

};