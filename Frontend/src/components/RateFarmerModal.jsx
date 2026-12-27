import { useState } from "react";

import API from "../services/api";

import { useToast } from "./ToastProvider";

import "../styles/rateFarmerModal.css";


function RateFarmerModal({
    order,
    onClose,
    onSuccess
}) {

    const {
        success,
        error: errorToast
    } = useToast();


    const [rating, setRating] = useState(0);

    const [hoverRating, setHoverRating] =
        useState(0);

    const [review, setReview] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    // =========================================
    // SUBMIT RATING
    // =========================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");


        // =====================================
        // VALIDATE RATING
        // =====================================

        if (rating === 0) {
            const message = "Please select a rating between 1 and 5 stars.";
            setError(message);
            errorToast(message);
            return;
        }

        // Validate feedback relevance to purchased crop
        if (review && review.trim()) {
            const revText = review.trim().toLowerCase();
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
                { key: "cotton", names: ["cotton", "kapas"] }
            ];

            for (const group of COMMON_CROPS) {
                const isPurchased = group.names.some(n => purchasedCrop.includes(n));
                if (!isPurchased) {
                    for (const badName of group.names) {
                        const regex = new RegExp(`(?:^|[\\s.,!?;'"])${badName}(?:[\\s.,!?;'"]|$)`, "i");
                        if (regex.test(revText)) {
                            const capBad = badName.charAt(0).toUpperCase() + badName.slice(1);
                            const msg = `Review Mismatch: This order is for '${order.crop_name}', but your feedback refers to '${capBad}'. Reviews must match the crop purchased.`;
                            setError(msg);
                            errorToast(msg);
                            return;
                        }
                    }
                }
            }
        }


        try {

            setLoading(true);


            const token =
                localStorage.getItem("token");


            const response = await API.post(

                "/ratings",

                {
                    order_id:
                        order.order_id,

                    rating:
                        rating,

                    review:
                        review.trim()
                },

                {
                    headers: {

                        Authorization:
                            `Bearer ${token}`

                    }

                }

            );


            if (response.data.success) {

                success(
                    "Thank you! Your rating has been submitted."
                );


                if (onSuccess) {

                    onSuccess();

                }


                onClose();

            }

            else {

                const message =
                    response.data?.message ||
                    "Failed to submit rating.";

                setError(message);

                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Rating Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Failed to submit rating.";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    return (

        <div
            className="rating-modal-overlay"
            onClick={onClose}
        >

            <div
                className="rating-modal"
                onClick={(e) =>
                    e.stopPropagation()
                }
            >


                {/* HEADER */}

                <div className="rating-modal-header">

                    <div>

                        <span className="rating-label">

                            RATE FARMER

                        </span>


                        <h2>

                            Rate Your Experience

                        </h2>

                    </div>


                    <button

                        className="rating-close"

                        onClick={onClose}

                    >

                        ×

                    </button>

                </div>



                {/* FARMER */}

                <div className="rating-farmer">

                    <div className="rating-farmer-icon">

                        🌾

                    </div>


                    <div>

                        <span>
                            Farmer
                        </span>

                        <strong>

                            {order.farmer_name ||
                                "Farmer"}

                        </strong>

                    </div>

                </div>



                {/* CROP */}

                <div className="rating-order-info">

                    <span>
                        Order
                    </span>

                    <strong>

                        #{order.order_id}

                    </strong>


                    <span>
                        Crop
                    </span>

                    <strong>

                        {order.crop_name ||
                            "Crop"}

                    </strong>

                </div>



                {/* STARS */}

                <div className="star-rating">

                    <p>
                        How was your experience?
                    </p>


                    <div className="stars">

                        {[1, 2, 3, 4, 5].map(
                            (star) => (

                                <button

                                    key={star}

                                    type="button"

                                    className={
                                        star <=
                                        (
                                            hoverRating ||
                                            rating
                                        )
                                            ? "star active"
                                            : "star"
                                    }

                                    onMouseEnter={() =>
                                        setHoverRating(
                                            star
                                        )
                                    }

                                    onMouseLeave={() =>
                                        setHoverRating(
                                            0
                                        )
                                    }

                                    onClick={() =>
                                        setRating(
                                            star
                                        )
                                    }

                                >

                                    ★

                                </button>

                            )
                        )}

                    </div>


                    {rating > 0 && (

                        <span className="rating-text">

                            {rating === 1 &&
                                "Poor"}

                            {rating === 2 &&
                                "Fair"}

                            {rating === 3 &&
                                "Good"}

                            {rating === 4 &&
                                "Very Good"}

                            {rating === 5 &&
                                "Excellent"}

                        </span>

                    )}

                </div>



                {/* REVIEW */}

                <div className="review-field">

                    <label>

                        Write a review

                        <span>
                            {" "}(optional)
                        </span>

                    </label>


                    <textarea

                        value={review}

                        onChange={(e) =>
                            setReview(
                                e.target.value
                            )
                        }

                        placeholder=
                            "Tell us about the quality, service, and your experience..."

                        maxLength={500}

                    />

                    <small>

                        {review.length}/500

                    </small>

                </div>



                {/* ERROR */}

                {error && (

                    <div className="rating-error">

                        ⚠ {error}

                    </div>

                )}



                {/* ACTIONS */}

                <div className="rating-actions">

                    <button

                        type="button"

                        className="rating-cancel"

                        onClick={onClose}

                        disabled={loading}

                    >

                        Cancel

                    </button>


                    <button

                        type="button"

                        className="rating-submit"

                        onClick={handleSubmit}

                        disabled={
                            loading ||
                            rating === 0
                        }

                    >

                        {loading

                            ? "Submitting..."

                            : "Submit Rating"

                        }

                    </button>

                </div>


            </div>

        </div>

    );

}


export default RateFarmerModal;