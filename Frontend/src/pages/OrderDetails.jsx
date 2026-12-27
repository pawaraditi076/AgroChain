import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";

import "../styles/orderDetails.css";


function OrderDetails() {

    const { id } = useParams();
    const navigate = useNavigate();

    const { success, error: errorToast } = useToast();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState("");


    // =========================================
    // TOKEN
    // =========================================

    const token = localStorage.getItem("token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };


    // =========================================
    // GET ORDER
    // =========================================

    const fetchOrder = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await API.get(
                `/orders/${id}`,
                config
            );

            if (response.data.success) {

                setOrder(response.data.data);

            } else {

                const message =
                    response.data.message ||
                    "Failed to load order details.";

                setError(message);
                errorToast(message);

            }

        } catch (err) {

            console.error(
                "Get Order Error:",
                err.response?.data || err.message
            );

            const message =
                err.response?.data?.message ||
                "Failed to load order details.";

            setError(message);
            errorToast(message);

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchOrder();

    }, [id]);


    // =========================================
    // UPDATE ORDER STATUS
    // =========================================

    const updateStatus = async (status) => {

        try {

            setUpdating(true);

            const response = await API.put(

                `/orders/${id}/status`,

                {
                    status: status
                },

                config

            );


            if (response.data.success) {

                setOrder(previous => ({

                    ...previous,

                    status: status

                }));


                success(

                    status === "accepted"

                        ? "Order accepted successfully!"

                        : "Order rejected successfully!"

                );

            } else {

                errorToast(
                    response.data.message ||
                    "Failed to update order status."
                );

            }

        } catch (err) {

            console.error(
                "Update Order Status Error:",
                err.response?.data || err.message
            );

            errorToast(
                err.response?.data?.message ||
                "Failed to update order status."
            );

        } finally {

            setUpdating(false);

        }

    };


    // =========================================
    // LOADING
    // =========================================

    if (loading) {

        return (

            <>
                <Navbar />

                <main className="order-details-page">

                    <div className="order-loading">

                        <div className="loading-spinner">
                            ⏳
                        </div>

                        <p>
                            Loading order details...
                        </p>

                    </div>

                </main>
            </>

        );

    }


    // =========================================
    // ERROR
    // =========================================

    if (error) {

        return (

            <>
                <Navbar />

                <main className="order-details-page">

                    <div className="order-error">

                        <div className="error-icon">
                            ⚠️
                        </div>

                        <h2>
                            Unable to Load Order
                        </h2>

                        <p>
                            {error}
                        </p>

                        <button
                            className="back-button"
                            onClick={() =>
                                navigate(
                                    "/farmer-notifications"
                                )
                            }
                        >
                            ← Back to Notifications
                        </button>

                    </div>

                </main>
            </>

        );

    }


    // =========================================
    // ORDER NOT FOUND
    // =========================================

    if (!order) {

        return (

            <>
                <Navbar />

                <main className="order-details-page">

                    <div className="order-error">

                        <div className="error-icon">
                            🌱
                        </div>

                        <h2>
                            Order Not Found
                        </h2>

                        <p>
                            The requested order could not
                            be found.
                        </p>

                        <button
                            className="back-button"
                            onClick={() =>
                                navigate(
                                    "/farmer-notifications"
                                )
                            }
                        >
                            ← Back to Notifications
                        </button>

                    </div>

                </main>
            </>

        );

    }


    // =========================================
    // ORDER VALUES
    // =========================================

    const buyerName =
        order.buyer_name ||
        order.full_name ||
        "Buyer";


    const cropName =
        order.crop_name ||
        "Crop";


    const quantity =
        Number(order.quantity || 0);


    const price =
        Number(order.price_per_unit || 0);


    const total =
        Number(order.total_amount || 0);


    const status =
        order.status || "pending";


    const unit =
        order.unit || "Kg";


    // =========================================
    // DATE
    // =========================================

    const orderDate = order.created_at
        ? new Date(order.created_at)
            .toLocaleDateString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                }
            )
        : "—";


    // =========================================
    // UI
    // =========================================

    return (

        <>

            <Navbar />


            <main className="order-details-page">


                <div className="order-details-container">


                    {/* =================================
                        BACK BUTTON
                    ================================= */}

                    <button

                        className="back-button"

                        onClick={() =>
                            navigate(
                                "/farmer-notifications"
                            )
                        }

                    >

                        ← Back to Notifications

                    </button>



                    {/* =================================
                        PAGE HEADER
                    ================================= */}

                    <div className="order-page-header">


                        <div>

                            <div className="order-section-label">

                                🌱 FARMER ACCOUNT

                            </div>


                            <h1>
                                Order Details
                            </h1>


                            <p>
                                Review the buyer's order
                                and respond to the request.
                            </p>

                        </div>


                        <div
                            className={
                                `order-status-badge ${status}`
                            }
                        >

                            {status === "pending" && "●"}

                            {status === "accepted" && "✓"}

                            {status === "rejected" && "✕"}

                            {status === "completed" && "✓"}

                            {" "}

                            {status}

                        </div>


                    </div>



                    {/* =================================
                        ORDER CARD
                    ================================= */}

                    <div className="order-main-card">


                        {/* ORDER TOP */}

                        <div className="order-card-top">

                            <div>

                                <span className="order-number">

                                    Order #

                                    {order.order_id || id}

                                </span>


                                <h2>
                                    {cropName}
                                </h2>

                            </div>


                            <div className="crop-icon">

                                🌱

                            </div>

                        </div>



                        {/* =================================
                            BUYER
                        ================================= */}

                        <div className="buyer-section">


                            <div className="buyer-icon">

                                👤

                            </div>


                            <div className="buyer-details">

                                <span className="buyer-label">

                                    Buyer

                                </span>


                                <strong>

                                    {buyerName}

                                </strong>

                            </div>


                        </div>



                        {/* =================================
                            ORDER INFORMATION
                        ================================= */}

                        <div className="order-info-grid">


                            <div className="order-info-box">

                                <span>
                                    Quantity
                                </span>

                                <strong>

                                    {quantity.toFixed(2)}
                                    {" "}
                                    {unit}

                                </strong>

                            </div>



                            <div className="order-info-box">

                                <span>
                                    Price
                                </span>

                                <strong>

                                    ₹{price.toFixed(2)}
                                    /{unit}

                                </strong>

                            </div>



                            <div className="order-info-box total-box">

                                <span>
                                    Total Amount
                                </span>

                                <strong>

                                    ₹{total.toFixed(2)}

                                </strong>

                            </div>

                        </div>



                        {/* =================================
                            ORDER DATE
                        ================================= */}

                        <div className="order-date">

                            <span>
                                Ordered on
                            </span>

                            <strong>
                                {orderDate}
                            </strong>

                        </div>

                        <div className="order-date" style={{ marginTop: "10px" }}>

                            <span>
                                Payment
                            </span>

                            <strong>
                                {String(order.payment_method || "COD").toUpperCase()} — {String(order.payment_status || "PENDING").toUpperCase()}
                                {order.transaction_id ? ` (Ref: ${order.transaction_id})` : ""}
                            </strong>

                        </div>



                        {/* =================================
                            PENDING ACTIONS
                        ================================= */}

                        {status === "pending" && (

                            <div className="order-action-section">


                                <h3>

                                    Respond to this order

                                </h3>


                                <p>

                                    Choose whether you want
                                    to accept or reject this
                                    buyer's request.

                                </p>


                                <div className="order-action-buttons">


                                    <button

                                        className=
                                            "accept-order-button"

                                        disabled={updating}

                                        onClick={() =>
                                            updateStatus(
                                                "accepted"
                                            )
                                        }

                                    >

                                        ✓ Accept Order

                                    </button>



                                    <button

                                        className=
                                            "reject-order-button"

                                        disabled={updating}

                                        onClick={() =>
                                            updateStatus(
                                                "rejected"
                                            )
                                        }

                                    >

                                        ✕ Reject Order

                                    </button>


                                </div>


                            </div>

                        )}



                        {/* =================================
                            ACCEPTED
                        ================================= */}

                        {status === "accepted" && (

                            <div className="status-message accepted-message">

                                <span className="status-message-icon">
                                    ✓
                                </span>

                                <div>

                                    <strong>
                                        Order Accepted
                                    </strong>

                                    <p>
                                        You have accepted this
                                        buyer's order.
                                    </p>

                                </div>

                            </div>

                        )}



                        {/* =================================
                            REJECTED
                        ================================= */}

                        {status === "rejected" && (

                            <div className="status-message rejected-message">

                                <span className="status-message-icon">
                                    ✕
                                </span>

                                <div>

                                    <strong>
                                        Order Rejected
                                    </strong>

                                    <p>
                                        You have rejected this
                                        buyer's order.
                                    </p>

                                </div>

                            </div>

                        )}



                        {/* =================================
                            COMPLETED
                        ================================= */}

                        {status === "completed" && (

                            <div className="status-message completed-message">

                                <span className="status-message-icon">
                                    ✓
                                </span>

                                <div>

                                    <strong>
                                        Order Completed
                                    </strong>

                                    <p>
                                        This order has been
                                        completed successfully.
                                    </p>

                                </div>

                            </div>

                        )}


                    </div>

                </div>

            </main>

        </>

    );

}


export default OrderDetails;