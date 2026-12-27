import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/ToastProvider";

import Navbar from "../components/Navbar";

import API from "../services/api";

import RateFarmerModal from "../components/RateFarmerModal";

import DeliveryAddressModal
    from "../components/Buyer/DeliveryAddressModal";

import "../styles/buyerDashboard.css";


function BuyerDashboard() {

    const {
        success,
        error: errorToast,
        warning,
        info
    } = useToast();


    // ==========================================
    // NAVIGATION
    // ==========================================

    const navigate = useNavigate();


    // ==========================================
    // LOGGED-IN BUYER
    // ==========================================

    const storedUser =
        localStorage.getItem("user");

    let buyer = null;

    try {

        buyer = storedUser
            ? JSON.parse(storedUser)
            : null;

    }

    catch {

        buyer = null;

    }


    // ==========================================
    // STATES
    // ==========================================

    const [crops, setCrops] =
        useState([]);

    const [search, setSearch] =
        useState("");

    const [category, setCategory] =
        useState("all");

    const [sortBy, setSortBy] =
        useState("none");

    const [loading, setLoading] =
        useState(true);


    // ==========================================
    // QUANTITY / ORDER MODAL
    // ==========================================

    const [selectedCrop, setSelectedCrop] =
        useState(null);

    const [orderQuantity, setOrderQuantity] =
        useState("");

    const [orderLoading, setOrderLoading] =
        useState(false);


    // ==========================================
    // DELIVERY ADDRESS MODAL
    // ==========================================

    const [deliveryCrop, setDeliveryCrop] =
        useState(null);

    const [deliveryQuantity, setDeliveryQuantity] =
        useState(1);


    // ==========================================
    // ORDER HISTORY
    // ==========================================

    const [orders, setOrders] =
        useState([]);

    const [ordersLoading, setOrdersLoading] =
        useState(true);


    // ==========================================
    // RATING STATES
    // ==========================================

    const [ratingOrder, setRatingOrder] =
        useState(null);

    const [ratedOrders, setRatedOrders] =
        useState({});


    // ==========================================
    // REVIEW STATES
    // ==========================================

    const [reviewFarmer, setReviewFarmer] =
        useState(null);

    const [farmerReviews, setFarmerReviews] =
        useState([]);

    const [reviewsLoading, setReviewsLoading] =
        useState(false);
    // ==========================================
    // UPI PAYMENT STATES
    // ==========================================
    const [upiPayOrder, setUpiPayOrder] = useState(null);
    const [upiTxnId, setUpiTxnId] = useState("");
    const [upiQrData, setUpiQrData] = useState(null);
    const [loadingUpiQr, setLoadingUpiQr] = useState(false);
    const [verifyingUpi, setVerifyingUpi] = useState(false);



    // ==========================================
    // FETCH MARKETPLACE CROPS
    // ==========================================

    const fetchCrops = async () => {

        try {

            const token =
                localStorage.getItem("token");


            const response =
                await API.get(
                    "/marketplace/crops",
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


            setCrops(
                response.data.data || []
            );

        }

        catch (error) {

            console.error(
                "Marketplace Error:",
                error.response?.data ||
                error.message
            );

            errorToast(
                error.response?.data?.message ||
                "Unable to load marketplace crops. Please try again."
            );

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // CHECK IF ORDER IS ALREADY RATED
    // ==========================================

    const checkOrderRating = async (
        orderId
    ) => {

        try {

            const token =
                localStorage.getItem("token");


            const response =
                await API.get(
                    `/ratings/order/${orderId}`,
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


            if (
                response.data.success
            ) {

                setRatedOrders(
                    previous => ({

                        ...previous,

                        [orderId]:
                            response.data.rated

                    })
                );

            }

        }

        catch (error) {

            console.error(
                "Check Rating Error:",
                error.response?.data ||
                error.message
            );

        }

    };


    // ==========================================
    // FETCH BUYER ORDERS
    // ==========================================

    const fetchOrders = async () => {

        try {

            const token =
                localStorage.getItem("token");


            const response =
                await API.get(
                    "/orders/buyer",
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


            const orderData =
                response.data.data || [];


            setOrders(orderData);


            // ==================================
            // CHECK COMPLETED ORDERS FOR RATING
            // ==================================

            const completedOrders =
                orderData.filter(
                    order =>
                        order.status ===
                        "completed"
                );


            completedOrders.forEach(
                order => {

                    checkOrderRating(
                        order.order_id
                    );

                }
            );

        }

        catch (error) {

            console.error(
                "Buyer Orders Error:",
                error.response?.data ||
                error.message
            );

            errorToast(
                error.response?.data?.message ||
                "Unable to load your orders. Please try again."
            );

        }

        finally {

            setOrdersLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD
    // ==========================================

    useEffect(() => {

        fetchCrops();

        fetchOrders();

    }, []);


    // ==========================================
    // CATEGORY LIST
    // ==========================================

    const categories = [

        ...new Set(

            crops
                .map(
                    crop =>
                        crop.category
                )
                .filter(Boolean)

        )

    ];


    // ==========================================
    // FILTER CROPS
    // ==========================================

    let filteredCrops =
        crops.filter((crop) => {

            const searchText =
                search
                    .trim()
                    .toLowerCase();


            const cropName =
                crop.crop_name
                    ?.toLowerCase() || "";


            const farmerName =
                crop.farmer_name
                    ?.toLowerCase() || "";


            const matchesSearch =
                cropName.includes(
                    searchText
                ) ||
                farmerName.includes(
                    searchText
                );


            const matchesCategory =
                category === "all" ||
                crop.category === category;


            return (
                matchesSearch &&
                matchesCategory
            );

        });


    // ==========================================
    // SORT BY DATE
    // ==========================================

    if (sortBy === "date") {

        filteredCrops.sort(
            (a, b) =>
                new Date(b.created_at) -
                new Date(a.created_at)
        );

    }


    // ==========================================
    // SORT BY RATING
    // ==========================================

    if (sortBy === "rating") {

        filteredCrops.sort(
            (a, b) =>
                Number(
                    b.farmer_rating || 0
                ) -
                Number(
                    a.farmer_rating || 0
                )
        );

    }


    // ==========================================
    // SORT BY PRICE LOW
    // ==========================================

    if (sortBy === "price-low") {

        filteredCrops.sort(
            (a, b) =>
                Number(a.price) -
                Number(b.price)
        );

    }


    // ==========================================
    // SORT BY PRICE HIGH
    // ==========================================

    if (sortBy === "price-high") {

        filteredCrops.sort(
            (a, b) =>
                Number(b.price) -
                Number(a.price)
        );

    }


    // ==========================================
    // BUY NOW
    // ==========================================

    const handleBuy = (crop) => {

        setSelectedCrop(crop);

        setOrderQuantity("");

    };


    // ==========================================
    // CLOSE QUANTITY MODAL
    // ==========================================

    const closeOrderModal = () => {

        if (orderLoading) {

            return;

        }


        setSelectedCrop(null);

        setOrderQuantity("");

    };


    // ==========================================
    // PLACE ORDER
    // STEP 1:
    // VALIDATE QUANTITY
    // STEP 2:
    // OPEN ADDRESS MODAL
    // ==========================================

    const handlePlaceOrder = () => {

        if (!selectedCrop) {

            return;

        }


        const quantity =
            Number(orderQuantity);


        // ======================================
        // VALIDATE QUANTITY
        // ======================================

        if (
            !quantity ||
            quantity <= 0
        ) {

            errorToast(
                "Please enter a valid quantity."
            );

            return;

        }


        // ======================================
        // CHECK AVAILABLE QUANTITY
        // ======================================

        if (
            quantity >
            Number(selectedCrop.quantity)
        ) {

            errorToast(
                `Only ${selectedCrop.quantity} ${selectedCrop.unit || "Kg"} available.`
            );

            return;

        }


        // ======================================
        // CLOSE QUANTITY MODAL
        // ======================================

        setSelectedCrop(null);


        // ======================================
        // SAVE DELIVERY ORDER DATA
        // ======================================

        setDeliveryCrop(
            selectedCrop
        );

        setDeliveryQuantity(
            quantity
        );

    };


    // ==========================================
    // CLOSE DELIVERY MODAL
    // ==========================================

    const closeDeliveryModal = () => {

        if (orderLoading) {

            return;

        }


        setDeliveryCrop(null);

        setDeliveryQuantity(1);

    };


    // ==========================================
    // DELIVERY ORDER SUCCESS
    // ==========================================

    const handleDeliverySuccess = async () => {

   
        setDeliveryCrop(null);

        setDeliveryQuantity(1);


        // ======================================
        // REFRESH ORDERS
        // ======================================

        setOrdersLoading(true);

        await fetchOrders();

    };


    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    const clearFilters = () => {

        setSearch("");

        setCategory("all");

        setSortBy("none");

    };


    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {

            return "-";

        }


        return new Date(
            date
        ).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );

    };


    // ==========================================
    // GET STATUS TEXT
    // ==========================================

    const getStatusText = (status) => {
        if (!status) return "Pending Acceptance";
        switch (status) {
            case "pending": return "Pending Acceptance";
            case "awaiting_payment": return "Awaiting UPI Payment";
            case "paid": return "Paid - Preparing";
            case "out_for_delivery": return "Out for Delivery";
            case "completed": return "Delivered & Completed";
            case "accepted": return "Accepted";
            case "rejected": return "Rejected";
            case "cancelled": return "Cancelled";
            default: return status.charAt(0).toUpperCase() + status.slice(1);
        }
    };

    // ==========================================
    // OPEN UPI PAYMENT MODAL & FETCH DYNAMIC QR
    // ==========================================

    const openUpiPaymentModal = async (order) => {
        setUpiPayOrder(order);
        setUpiTxnId("");
        setUpiQrData(null);
        setLoadingUpiQr(true);
        try {
            const token = localStorage.getItem("token");
            const response = await API.get(`/orders/${order.order_id}/upi-qr`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data?.success) {
                setUpiQrData(response.data.data);
            } else {
                errorToast(response.data?.message || "Unable to load UPI payment QR code.");
            }
        } catch (err) {
            console.error("UPI QR load error:", err);
            errorToast(err.response?.data?.message || "Unable to load UPI payment QR code.");
        } finally {
            setLoadingUpiQr(false);
        }
    };

    // ==========================================
    // SUBMIT UPI TRANSACTION REFERENCE
    // ==========================================

    const handleConfirmUpiPayment = async () => {
        if (!upiPayOrder) return;
        const cleanTxn = upiTxnId.trim();
        if (!cleanTxn || !/^[A-Za-z0-9._-]{6,60}$/.test(cleanTxn)) {
            errorToast("Please enter a valid 6-60 character UPI Transaction Reference / UTR after completing payment.");
            return;
        }
        try {
            setVerifyingUpi(true);
            const token = localStorage.getItem("token");
            const response = await API.post(
                `/orders/${upiPayOrder.order_id}/upi-reference`,
                { transaction_id: cleanTxn },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data.success) {
                success("Payment reference submitted! Status is now Awaiting Verification.");
                setUpiPayOrder(null);
                setUpiQrData(null);
                setUpiTxnId("");
                fetchOrders();
            } else {
                errorToast(response.data?.message || "Failed to submit UPI payment reference.");
            }
        } catch (err) {
            console.error("UPI submission error:", err);
            errorToast(err.response?.data?.message || "Failed to submit UPI payment reference.");
        } finally {
            setVerifyingUpi(false);
        }
    };


    // ==========================================
    // VIEW FARMER REVIEWS
    // ==========================================

    const handleViewReviews = async (
        farmerId,
        farmerName
    ) => {

        try {

            setReviewsLoading(true);


            setReviewFarmer({

                farmer_id:
                    farmerId,

                farmer_name:
                    farmerName

            });


            const token =
                localStorage.getItem("token");


            const response =
                await API.get(
                    `/ratings/farmer/${farmerId}/reviews`,
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


            if (
                response.data.success
            ) {

                setFarmerReviews(
                    response.data.data || []
                );

            }

            else {

                setFarmerReviews([]);

            }

        }

        catch (error) {

            console.error(
                "Reviews Error:",
                error.response?.data ||
                error.message
            );

            errorToast(
                error.response?.data?.message ||
                "Unable to load farmer reviews. Please try again."
            );

            setFarmerReviews([]);

        }

        finally {

            setReviewsLoading(false);

        }

    };


    // ==========================================
    // CLOSE REVIEWS
    // ==========================================

    const closeReviews = () => {

        setReviewFarmer(null);

        setFarmerReviews([]);

    };


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="buyer-dashboard">


                {/* =================================
                    WELCOME
                ================================= */}

                <section className="buyer-welcome">

                    <div>

                        <p className="buyer-label">

                            🛒 BUYER DASHBOARD

                        </p>


                        <h1>

                            Welcome,{" "}

                            {buyer?.full_name ||
                                "Buyer"}!

                        </h1>


                        <p>

                            Find fresh crops directly
                            from farmers.

                        </p>

                    </div>


                    {/* =================================
                        BUYER NOTIFICATIONS
                    ================================= */}

                    <button
                        type="button"
                        className="buyer-notification-btn"
                        onClick={() =>
                            navigate("/buyer-notifications")
                        }
                    >

                        🔔 Notifications

                    </button>

                </section>



                {/* =================================
                    SEARCH & FILTER
                ================================= */}

                <section className="marketplace-tools">


                    {/* SEARCH */}

                    <div className="search-box">

                        <span>
                            🔍
                        </span>


                        <input

                            type="text"

                            placeholder=
                                "Search crop or farmer..."

                            value={search}

                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }

                        />

                    </div>



                    {/* FILTERS */}

                    <div className="filter-box">


                        {/* CATEGORY */}

                        <select

                            value={category}

                            onChange={(e) =>
                                setCategory(
                                    e.target.value
                                )
                            }

                        >

                            <option value="all">

                                All Categories

                            </option>


                            {categories.map(
                                (item) => (

                                    <option
                                        key={item}
                                        value={item}
                                    >

                                        {item}

                                    </option>

                                )
                            )}

                        </select>



                        {/* SORT */}

                        <select

                            value={sortBy}

                            onChange={(e) =>
                                setSortBy(
                                    e.target.value
                                )
                            }

                        >

                            <option value="none">

                                Sort By

                            </option>


                            <option value="date">

                                Newest

                            </option>


                            <option value="rating">

                                Highest Rating

                            </option>


                            <option value="price-low">

                                Price: Low to High

                            </option>


                            <option value="price-high">

                                Price: High to Low

                            </option>

                        </select>



                        {/* CLEAR */}

                        {(search ||
                            category !== "all" ||
                            sortBy !== "none") && (

                            <button

                                className=
                                    "clear-filter-btn"

                                onClick={
                                    clearFilters
                                }

                            >

                                Clear

                            </button>

                        )}

                    </div>

                </section>



                {/* =================================
                    AVAILABLE CROPS
                ================================= */}

                <section className="available-section">


                    <div className="section-title-row">

                        <div>

                            <p className="section-label">

                                MARKETPLACE

                            </p>


                            <h2>

                                Fresh Crops Available

                            </h2>

                        </div>


                        <span className="crop-count">

                            {filteredCrops.length}

                            {" "}

                            {
                                filteredCrops.length === 1
                                    ? "crop"
                                    : "crops"
                            }

                            {" "}available

                        </span>

                    </div>



                    {/* LOADING */}

                    {loading ? (

                        <div className="buyer-message">

                            <div>
                                🌱
                            </div>

                            <h3>

                                Loading crops...

                            </h3>

                            <p>

                                Please wait.

                            </p>

                        </div>

                    )


                    /* NO CROPS */

                    : filteredCrops.length === 0 ? (

                        <div className="buyer-message">

                            <div>
                                🌱
                            </div>


                            <h3>

                                No crops found

                            </h3>


                            <p>

                                Try another crop,
                                farmer or category.

                            </p>


                            {(search ||
                                category !== "all") && (

                                <button

                                    className=
                                        "clear-empty-btn"

                                    onClick={
                                        clearFilters
                                    }

                                >

                                    Clear Filters

                                </button>

                            )}

                        </div>

                    )


                    /* CROPS */

                    : (

                        <div className="buyer-crop-grid">

                            {filteredCrops.map(
                                (crop) => (

                                    <div

                                        className=
                                            "buyer-crop-card"

                                        key={
                                            crop.crop_id
                                        }

                                    >


                                        {/* IMAGE */}

                                        <div className="buyer-crop-image">

                                            {crop.image ? (

                                                <img
                                                    src={`http://localhost:5000${crop.image}`}
                                                    alt={crop.crop_name}
                                                />

                                            ) : (

                                                <div className="no-crop-image">
                                                    🌱
                                                </div>

                                            )}

                                        </div>



                                        {/* CONTENT */}

                                        <div className="buyer-crop-content">


                                            {/* NAME */}

                                            <div className="crop-name-row">

                                                <h3>

                                                    {
                                                        crop.crop_name
                                                    }

                                                </h3>


                                                <span>

                                                    {
                                                        crop.category
                                                    }

                                                </span>

                                            </div>



                                            {/* FARMER */}

                                            <p className="farmer-name">

                                                👨‍🌾{" "}

                                                {
                                                    crop.farmer_name ||
                                                    "Farmer"
                                                }

                                            </p>



                                            {/* FARMER RATING */}

                                            <div className="farmer-rating-section">

                                                <div className="farmer-rating">

                                                    ⭐{" "}

                                                    {crop.farmer_rating !==
                                                        null &&
                                                     crop.farmer_rating !==
                                                        undefined
                                                        ? Number(
                                                            crop.farmer_rating
                                                        ).toFixed(1)
                                                        : "New Farmer"
                                                    }


                                                    {crop.farmer_rating !==
                                                        null &&
                                                     crop.farmer_rating !==
                                                        undefined && (

                                                        <span>

                                                            {" "}/ 5

                                                        </span>

                                                    )}

                                                </div>


                                                {crop.farmer_total_ratings !==
                                                    undefined &&
                                                 crop.farmer_total_ratings !==
                                                    null && (

                                                    <span className="rating-count">

                                                        (
                                                        {
                                                            crop.farmer_total_ratings
                                                        }

                                                        {" "}

                                                        {
                                                            Number(
                                                                crop.farmer_total_ratings
                                                            ) === 1
                                                                ? "rating"
                                                                : "ratings"
                                                        }

                                                        )

                                                    </span>

                                                )}

                                            </div>



                                            {/* VIEW REVIEWS */}

                                            {crop.farmer_id && (

                                                <button

                                                    type="button"

                                                    className=
                                                        "view-reviews-btn"

                                                    onClick={() =>
                                                        handleViewReviews(

                                                            crop.farmer_id,

                                                            crop.farmer_name ||
                                                            "Farmer"

                                                        )
                                                    }

                                                >

                                                    💬 View Reviews

                                                </button>

                                            )}



                                            {/* DETAILS */}

                                            <div className="buyer-crop-details">


                                                <div>

                                                    <small>

                                                        Available

                                                    </small>


                                                    <strong>

                                                        {
                                                            crop.quantity
                                                        }

                                                        {" "}

                                                        {
                                                            crop.unit ||
                                                            "Kg"
                                                        }

                                                    </strong>

                                                </div>



                                                <div>

                                                    <small>

                                                        Price

                                                    </small>


                                                    <strong className="crop-price">

                                                        ₹

                                                        {
                                                            crop.price
                                                        }


                                                        <span>

                                                            /

                                                            {
                                                                crop.unit ||
                                                                "Kg"
                                                            }

                                                        </span>

                                                    </strong>

                                                </div>

                                            </div>



                                            {/* BUY */}

                                            <button

                                                className=
                                                    "buy-now-btn"

                                                onClick={() =>
                                                    handleBuy(
                                                        crop
                                                    )
                                                }

                                            >

                                                🛒 Buy Now

                                            </button>


                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    )}

                </section>



                {/* =================================
                    ORDER HISTORY
                ================================= */}

                <section className="order-history">


                    <div className="section-title-row">

                        <div>

                            <p className="section-label">

                                YOUR ACTIVITY

                            </p>


                            <h2>

                                Order History

                            </h2>

                        </div>


                        <span className="crop-count">

                            {orders.length}

                            {" "}

                            {
                                orders.length === 1
                                    ? "order"
                                    : "orders"
                            }

                        </span>

                    </div>



                    {/* LOADING */}

                    {ordersLoading ? (

                        <div className="buyer-message">

                            <div>
                                📦
                            </div>

                            <h3>

                                Loading orders...

                            </h3>

                        </div>

                    )


                    /* NO ORDERS */

                    : orders.length === 0 ? (

                        <div className="empty-orders">

                            <div className="order-icon">

                                🛍️

                            </div>


                            <h3>

                                No orders yet

                            </h3>


                            <p>

                                Your purchases will
                                appear here.

                            </p>

                        </div>

                    )


                    /* ORDERS */

                    : (

                        <div className="order-list">

                            {orders.map(
                                (order) => (

                                    <div

                                        className="order-card"

                                        key={
                                            order.order_id
                                        }

                                    >


                                        {/* ORDER HEADER */}

                                        <div className="order-card-header">

                                            <div>

                                                <p className="order-number">

                                                    Order #

                                                    {
                                                        order.order_id
                                                    }

                                                </p>


                                                <h3>

                                                    {
                                                        order.crop_name
                                                    }

                                                </h3>

                                            </div>


                                            <span

                                                className={
                                                    `order-status ${
                                                        order.status ||
                                                        "pending"
                                                    }`
                                                }

                                            >

                                                {getStatusText(
                                                    order.status
                                                )}

                                            </span>

                                        </div>



                                        {/* FARMER */}

                                        <p className="order-farmer">

                                            👨‍🌾{" "}

                                            {
                                                order.farmer_name ||
                                                "Farmer"
                                            }

                                        </p>



                                        {/* ORDER DETAILS */}

                                        <div className="order-details">


                                            <div>

                                                <small>

                                                    Quantity

                                                </small>


                                                <strong>

                                                    {
                                                        order.quantity
                                                    }

                                                    {" "}

                                                    {
                                                        order.unit ||
                                                        "Kg"
                                                    }

                                                </strong>

                                            </div>



                                            <div>

                                                <small>

                                                    Price

                                                </small>


                                                <strong>

                                                    ₹

                                                    {
                                                        order.price_per_unit
                                                    }

                                                    /

                                                    {
                                                        order.unit ||
                                                        "Kg"
                                                    }

                                                </strong>

                                            </div>



                                            <div>

                                                <small>

                                                    Total

                                                </small>


                                                <strong className="order-total-price">

                                                    ₹

                                                    {
                                                        order.total_amount
                                                    }

                                                </strong>

                                            </div>

                                        </div>

                                        {/* PAYMENT INFO */}
                                        {(() => {
                                            const payStatus = String(order.payment_status || "PENDING").toUpperCase();
                                            const isUpi = String(order.payment_method || "").toUpperCase() === "UPI";
                                            const isPaid = payStatus === "PAID" || payStatus === "COMPLETED";
                                            const isAwaitingVerification = payStatus === "AWAITING_VERIFICATION";
                                            const isFailed = payStatus === "FAILED";
                                            const canBuyerSubmitUpi =
                                                isUpi &&
                                                ["accepted", "awaiting_payment"].includes(order.status) &&
                                                ["PENDING", "FAILED"].includes(payStatus);

                                            return (
                                                <>
                                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#f8fafc", borderRadius: "8px", margin: "10px 0", fontSize: "0.88rem", border: "1px solid #e2e8f0" }}>
                                                        <div>
                                                            <span style={{ color: "#64748b" }}>Payment: </span>
                                                            <strong>{isUpi ? "💳 UPI (Online QR Code)" : "💵 Cash on Delivery (COD)"}</strong>
                                                            {order.transaction_id && <small style={{ display: "block", color: "#64748b", fontSize: "0.74rem" }}>UTR / Ref: {order.transaction_id}</small>}
                                                            {order.payment_reference && <small style={{ display: "block", color: "#64748b", fontSize: "0.74rem" }}>Order Ref: {order.payment_reference}</small>}
                                                        </div>
                                                        <span style={{
                                                            padding: "4px 10px",
                                                            borderRadius: "12px",
                                                            fontSize: "0.78rem",
                                                            fontWeight: "600",
                                                            background: isPaid ? "#dcfce7" : isAwaitingVerification ? "#dbeafe" : isFailed ? "#fee2e2" : "#fef9c3",
                                                            color: isPaid ? "#166534" : isAwaitingVerification ? "#1e40af" : isFailed ? "#991b1b" : "#854d0e"
                                                        }}>
                                                            {isUpi
                                                                ? (isPaid
                                                                    ? "✓ PAID (Verified)"
                                                                    : isAwaitingVerification
                                                                        ? "⏳ AWAITING_VERIFICATION"
                                                                        : isFailed
                                                                            ? "✕ FAILED (Resubmit UTR)"
                                                                            : "⏳ PENDING")
                                                                : (isPaid || order.status === "completed" ? "✓ Cash Paid" : `💵 Pay ₹${order.total_amount} on Delivery`)
                                                            }
                                                        </span>
                                                    </div>

                                                    {isUpi && isAwaitingVerification && (
                                                        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "12px", margin: "10px 0", fontSize: "0.85rem", color: "#1e40af" }}>
                                                            <strong>Payment Reference Submitted ({order.transaction_id})</strong> — Awaiting verification by the farmer/admin before dispatch.
                                                        </div>
                                                    )}

                                                    {canBuyerSubmitUpi && (
                                                        <div style={{ background: isFailed ? "#fef2f2" : "#fffbeb", border: isFailed ? "1px solid #fecaca" : "1px solid #fde68a", borderRadius: "8px", padding: "12px", margin: "10px 0" }}>
                                                            <p style={{ margin: "0 0 8px 0", color: isFailed ? "#991b1b" : "#92400e", fontWeight: "600", fontSize: "0.88rem" }}>
                                                                {isFailed
                                                                    ? "Previous payment verification failed. Scan the QR code and submit a valid UPI Transaction Reference / UTR."
                                                                    : "Farmer accepted your order! Scan the dynamic UPI QR Code and submit your Transaction Reference."}
                                                            </p>
                                                            <button
                                                                type="button"
                                                                style={{
                                                                    background: "#16a34a",
                                                                    color: "white",
                                                                    border: "none",
                                                                    borderRadius: "6px",
                                                                    padding: "8px 16px",
                                                                    fontWeight: "700",
                                                                    cursor: "pointer",
                                                                    display: "inline-flex",
                                                                    alignItems: "center",
                                                                    gap: "6px",
                                                                    fontSize: "0.88rem"
                                                                }}
                                                                onClick={() => openUpiPaymentModal(order)}
                                                            >
                                                                💳 Pay via UPI / QR Code (₹{order.total_amount})
                                                            </button>
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                        {/* DELIVERY ADDRESS */}

                                        <div className="buyer-order-address">

                                            <div className="buyer-order-address-title">

                                                📍 Delivery Address

                                            </div>


                                            <p>

                                                {
                                                    order.delivery_address
                                                }

                                            </p>


                                            <p>

                                                {
                                                    order.delivery_village
                                                },

                                                {" "}

                                                {
                                                    order.delivery_taluka
                                                },

                                                {" "}

                                                {
                                                    order.delivery_district
                                                }

                                            </p>


                                            <p>

                                                {
                                                    order.delivery_state
                                                }

                                                {" - "}

                                                {
                                                    order.delivery_pincode
                                                }

                                            </p>

                                        </div>



                                        {/* ORDER DATE */}

                                        <div className="order-date">

                                            Ordered on{" "}

                                            {
                                                formatDate(
                                                    order.order_date
                                                )
                                            }

                                        </div>



                                        {/* RATE FARMER */}

                                        {order.status ===
                                            "completed" && (

                                            <>

                                                {ratedOrders[
                                                    order.order_id
                                                ] ? (

                                                    <button

                                                        type="button"

                                                        className=
                                                            "already-rated-button"

                                                        disabled

                                                    >

                                                        ✓ Rated

                                                    </button>

                                                ) : (

                                                    <button

                                                        type="button"

                                                        className=
                                                            "rate-farmer-button"

                                                        onClick={() =>
                                                            setRatingOrder(
                                                                order
                                                            )
                                                        }

                                                    >

                                                        ⭐ Rate Farmer

                                                    </button>

                                                )}

                                            </>

                                        )}

                                    </div>

                                )
                            )}

                        </div>

                    )}

                </section>



                {/* =================================
                    QUANTITY ORDER MODAL
                ================================= */}

                {selectedCrop && (

                    <div

                        className=
                            "order-modal-overlay"

                        onClick={
                            closeOrderModal
                        }

                    >

                        <div

                            className=
                                "order-modal"

                            onClick={(e) =>
                                e.stopPropagation()
                            }

                        >


                            {/* CLOSE */}

                            <button

                                className=
                                    "order-close-btn"

                                onClick={
                                    closeOrderModal
                                }

                                disabled={
                                    orderLoading
                                }

                            >

                                ×

                            </button>


                            <p className="section-label">

                                PLACE ORDER

                            </p>


                            <h2>

                                {
                                    selectedCrop.crop_name
                                }

                            </h2>


                            <p className="order-farmer">

                                👨‍🌾{" "}

                                {
                                    selectedCrop.farmer_name ||
                                    "Farmer"
                                }

                            </p>


                            <div className="order-price">

                                ₹

                                {
                                    selectedCrop.price
                                }

                                <span>

                                    /

                                    {
                                        selectedCrop.unit ||
                                        "Kg"
                                    }

                                </span>

                            </div>


                            <p className="available-text">

                                Available:

                                {" "}

                                {
                                    selectedCrop.quantity
                                }

                                {" "}

                                {
                                    selectedCrop.unit ||
                                    "Kg"
                                }

                            </p>


                            <label>

                                Quantity

                            </label>


                            <input

                                type="number"

                                min="1"

                                max={
                                    selectedCrop.quantity
                                }

                                step="0.01"

                                value={
                                    orderQuantity
                                }

                                onChange={(e) =>
                                    setOrderQuantity(
                                        e.target.value
                                    )
                                }

                                placeholder={
                                    `Enter quantity in ${selectedCrop.unit || "Kg"}`
                                }

                                disabled={
                                    orderLoading
                                }

                            />


                            {/* TOTAL */}

                            {Number(
                                orderQuantity
                            ) > 0 && (

                                <div className="order-total">

                                    <span>

                                        Total Amount

                                    </span>


                                    <strong>

                                        ₹

                                        {(
                                            Number(
                                                orderQuantity
                                            ) *

                                            Number(
                                                selectedCrop.price
                                            )

                                        ).toFixed(2)}

                                    </strong>

                                </div>

                            )}


                            {/* NEXT: DELIVERY ADDRESS */}

                            <button

                                className=
                                    "place-order-btn"

                                onClick={
                                    handlePlaceOrder
                                }

                                disabled={
                                    orderLoading
                                }

                            >

                                Continue to Delivery Address

                            </button>


                        </div>

                    </div>

                )}



                {/* =================================
                    DELIVERY ADDRESS MODAL
                ================================= */}

                {deliveryCrop && (

                    <DeliveryAddressModal

                        crop={
                            deliveryCrop
                        }

                        quantity={
                            deliveryQuantity
                        }

                        onClose={
                            closeDeliveryModal
                        }

                        onSuccess={
                            handleDeliverySuccess
                        }

                    />

                )}



                {/* =================================
                    RATE FARMER MODAL
                ================================= */}

                {ratingOrder && (

                    <RateFarmerModal

                        order={
                            ratingOrder
                        }

                        onClose={() =>
                            setRatingOrder(null)
                        }

                        onSuccess={async () => {

                            setRatingOrder(null);

                            setOrdersLoading(true);

                            await fetchOrders();

                        }}

                    />

                )}



                {/* =================================
                    FARMER REVIEWS MODAL
                ================================= */}

                {reviewFarmer && (

                    <div

                        className=
                            "reviews-modal-overlay"

                        onClick={
                            closeReviews
                        }

                    >

                        <div

                            className=
                                "reviews-modal"

                            onClick={(e) =>
                                e.stopPropagation()
                            }

                        >


                            {/* HEADER */}

                            <div className="reviews-modal-header">
                                <div>
                                    <p className="section-label">FARMER REVIEWS</p>
                                    <h2>{reviewFarmer.farmer_name}</h2>
                                </div>
                                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                    <button
                                        type="button"
                                        className="secondary-btn"
                                        style={{ fontSize: "0.82rem", padding: "6px 12px", cursor: "pointer", borderRadius: "6px", border: "1px solid #16a34a", color: "#16a34a", background: "white", fontWeight: "600" }}
                                        onClick={() => {
                                            const compOrder = orders.find(o => Number(o.farmer_id) === Number(reviewFarmer.farmer_id) && o.status === "completed");
                                            if (!compOrder) {
                                                errorToast("Feedback Validation: You can only submit ratings and feedback for crops you have actually purchased and completed. You have not completed an order with this farmer yet.");
                                                return;
                                            }
                                            if (ratedOrders[compOrder.order_id]) {
                                                errorToast("Feedback Validation: You have already submitted feedback for your completed order with this farmer.");
                                                return;
                                            }
                                            setRatingOrder(compOrder);
                                            closeReviews();
                                        }}
                                    >
                                        ⭐ Write a Review
                                    </button>
                                    <button type="button" className="reviews-close-btn" onClick={closeReviews}>
                                        ×
                                    </button>
                                </div>
                            </div>



                            {/* LOADING */}

                            {reviewsLoading ? (

                                <div className=
                                    "reviews-loading"
                                >

                                    <div>
                                        ⭐
                                    </div>

                                    <h3>

                                        Loading Reviews...

                                    </h3>

                                    <p>

                                        Please wait.

                                    </p>

                                </div>

                            )


                            /* NO REVIEWS */

                            : farmerReviews.length === 0 ? (

                                <div className=
                                    "no-reviews"
                                >

                                    <div>
                                        💬
                                    </div>

                                    <h3>

                                        No Reviews Yet

                                    </h3>

                                    <p>

                                        This farmer has not
                                        received any reviews yet.

                                    </p>

                                </div>

                            )


                            /* REVIEWS */

                            : (

                                <div className=
                                    "reviews-list"
                                >

                                    {farmerReviews.map(
                                        (
                                            review,
                                            index
                                        ) => (

                                            <div

                                                className=
                                                    "review-item"

                                                key={
                                                    review.rating_id ||
                                                    index
                                                }

                                            >


                                                {/* REVIEW HEADER */}

                                                <div className=
                                                    "review-item-header"
                                                >

                                                    <div>

                                                        <strong>

                                                            👤{" "}

                                                            {
                                                                review.buyer_name ||
                                                                "Buyer"
                                                            }

                                                        </strong>


                                                        <span>

                                                            {
                                                                review.crop_name ||
                                                                "Crop"
                                                            }

                                                        </span>

                                                    </div>


                                                    {/* STARS */}

                                                    <div className="review-stars">

                                                        {[1, 2, 3, 4, 5].map(
                                                            (star) => (

                                                                <span

                                                                    key={
                                                                        star
                                                                    }

                                                                    className={

                                                                        star <=
                                                                        Number(
                                                                            review.rating
                                                                        )

                                                                            ? "filled-star"

                                                                            : "empty-star"

                                                                    }

                                                                >

                                                                    ★

                                                                </span>

                                                            )
                                                        )}

                                                    </div>

                                                </div>



                                                {/* REVIEW TEXT */}

                                                <p className=
                                                    "review-text"
                                                >

                                                    {
                                                        review.review ||
                                                        "No written feedback."
                                                    }

                                                </p>



                                                {/* DATE */}

                                                <span className=
                                                    "review-date"
                                                >

                                                    {
                                                        formatDate(
                                                            review.created_at ||
                                                            review.rating_date
                                                        )
                                                    }

                                                </span>

                                            </div>

                                        )
                                    )}

                                </div>

                            )}

                        </div>

                    </div>

                )}

            
                {/* =================================
                    UPI QR CODE PAYMENT MODAL
                ================================= */}
                {upiPayOrder && (
                    <div className="reviews-modal-overlay" onClick={() => setUpiPayOrder(null)}>
                        <div className="reviews-modal" style={{ maxWidth: "460px" }} onClick={(e) => e.stopPropagation()}>
                            <div className="reviews-modal-header">
                                <div>
                                    <p className="section-label">ONLINE PAYMENT</p>
                                    <h2>UPI Payment (QR Code)</h2>
                                </div>
                                <button type="button" className="reviews-close-btn" onClick={() => setUpiPayOrder(null)}>
                                    ×
                                </button>
                            </div>
                            <div style={{ textAlign: "center", padding: "10px 0" }}>
                                <p style={{ margin: "0 0 4px 0", color: "#64748b", fontSize: "0.9rem" }}>
                                    Farmer: <strong>{upiQrData?.farmer_name || upiPayOrder.farmer_name || "Farmer"}</strong> | Order: <strong>#{upiPayOrder.order_id}</strong> ({upiPayOrder.crop_name})
                                </p>
                                <div style={{ fontSize: "1.7rem", fontWeight: "800", color: "#16a34a", margin: "8px 0" }}>
                                    ₹{Number(upiQrData?.total_amount ?? upiPayOrder.total_amount).toFixed(2)}
                                </div>
                                <p style={{ fontSize: "0.85rem", color: "#475569", marginBottom: "12px" }}>
                                    Scan with Google Pay, PhonePe, Paytm, BHIM, or any UPI app:
                                </p>
                                <div style={{ display: "inline-block", padding: "12px", background: "#f8fafc", border: "2px solid #16a34a", borderRadius: "12px", minWidth: "220px", minHeight: "220px" }}>
                                    {loadingUpiQr ? (
                                        <p style={{ padding: "80px 16px", color: "#64748b", margin: 0 }}>Generating QR code...</p>
                                    ) : upiQrData?.qr_data_url ? (
                                        <img
                                            src={upiQrData.qr_data_url}
                                            alt="Farmer UPI QR Code"
                                            style={{ width: "220px", height: "220px", display: "block" }}
                                        />
                                    ) : (
                                        <p style={{ padding: "70px 16px", color: "#dc2626", margin: 0, fontSize: "0.85rem" }}>
                                            UPI QR code unavailable. Check farmer UPI setup.
                                        </p>
                                    )}
                                </div>
                                {upiQrData?.upi_id && (
                                    <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "10px 0 4px 0" }}>
                                        Farmer UPI ID: <code>{upiQrData.upi_id}</code>
                                    </p>
                                )}
                                {upiQrData?.payment_reference && (
                                    <p style={{ fontSize: "0.78rem", color: "#64748b", margin: "0 0 14px 0" }}>
                                        Order Reference: <code>{upiQrData.payment_reference}</code>
                                    </p>
                                )}
                                <div style={{ textAlign: "left", background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                    <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                                        UPI Transaction Reference / UTR *:
                                    </label>
                                    <input
                                        type="text"
                                        value={upiTxnId}
                                        onChange={(e) => setUpiTxnId(e.target.value)}
                                        placeholder="Enter 12-digit UTR / Transaction ID from your UPI app"
                                        style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.88rem", boxSizing: "border-box" }}
                                    />
                                    <small style={{ display: "block", color: "#64748b", marginTop: "6px", fontSize: "0.75rem" }}>
                                        After submitting, payment remains Awaiting Verification until confirmed by the farmer/admin.
                                    </small>
                                </div>
                                <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
                                    <button
                                        type="button"
                                        style={{ flex: 1, padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: "white", cursor: "pointer", fontWeight: "600" }}
                                        onClick={() => setUpiPayOrder(null)}
                                        disabled={verifyingUpi}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        style={{ flex: 1, padding: "10px", border: "none", borderRadius: "8px", background: "#16a34a", color: "white", cursor: "pointer", fontWeight: "700" }}
                                        onClick={handleConfirmUpiPayment}
                                        disabled={verifyingUpi || loadingUpiQr || !upiQrData}
                                    >
                                        {verifyingUpi ? "Submitting..." : "Submit Payment Reference"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
</main>

        </>

    );

}


export default BuyerDashboard;