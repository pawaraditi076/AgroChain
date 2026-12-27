import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";

import { useToast } from "../components/ToastProvider";

import "../styles/adminAnalytics.css";


function AdminAnalytics() {

    const navigate = useNavigate();

    const {
        error: errorToast
    } = useToast();


    const [analytics, setAnalytics] = useState({
        totalFarmers: 0,
        totalBuyers: 0,
        totalCrops: 0,
        totalOrders: 0,
        completedOrders: 0,
        pendingOrders: 0,
        acceptedOrders: 0,
        rejectedOrders: 0,
        cancelledOrders: 0,
        platformSales: 0,
        averageRating: 0
    });

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    // ==========================================
    // FETCH ANALYTICS
    // ==========================================

    const fetchAnalytics = async () => {

        try {

            setLoading(true);

            setError("");

            const token =
                localStorage.getItem("token");


            if (!token) {

                const message =
                    "Authentication token not found.";

                setError(message);

                errorToast(message);

                return;

            }


            const response = await API.get(
                "/admin/analytics",
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            console.log(
                "Admin Analytics:",
                response.data
            );


            if (response.data.success) {

                setAnalytics(
                    response.data.data
                );

            } else {

                const message =
                    response.data.message ||
                    "Failed to load analytics.";

                setError(message);

                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Analytics Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Unable to load analytics.";

            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD + AUTO REFRESH
    // ==========================================

    useEffect(() => {

        fetchAnalytics();


        const interval =
            setInterval(() => {

                fetchAnalytics();

            }, 15000);


        return () => {

            clearInterval(interval);

        };

    }, []);


    // ==========================================
    // FORMAT MONEY
    // ==========================================

    const formatMoney = (amount) => {

        return (
            Number(amount) || 0
        ).toLocaleString(
            "en-IN",
            {
                maximumFractionDigits: 2
            }
        );

    };


    // ==========================================
    // BACK
    // ==========================================

    const handleBack = () => {

        navigate("/admin");

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <>

                <Navbar />

                <main className="admin-analytics-page">

                    <div className="admin-analytics-loading">

                        <div>
                            📊
                        </div>

                        <h3>
                            Loading analytics...
                        </h3>

                        <p>
                            Fetching the latest
                            platform statistics.
                        </p>

                    </div>

                </main>

            </>

        );

    }


    return (

        <>

            <Navbar />


            <main className="admin-analytics-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <section className="admin-analytics-header">

                    <div>

                        <button
                            type="button"
                            className="admin-analytics-back"
                            onClick={handleBack}
                        >
                            ← Back to Dashboard
                        </button>


                        <p className="admin-analytics-label">
                            ADMINISTRATION
                        </p>


                        <h1>
                            Platform Analytics
                        </h1>


                        <p>
                            Monitor SmartFarm platform
                            performance using real-time data.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="admin-analytics-refresh"
                        onClick={fetchAnalytics}
                    >
                        ↻ Refresh
                    </button>

                </section>



                {/* ==================================
                    ERROR
                ================================== */}

                {error && (

                    <div className="admin-analytics-error">

                        ⚠️ {error}

                    </div>

                )}



                {/* ==================================
                    MAIN STATISTICS
                ================================== */}

                <section className="analytics-stat-grid">


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            👨‍🌾
                        </div>

                        <div>

                            <strong>
                                {analytics.totalFarmers}
                            </strong>

                            <span>
                                Total Farmers
                            </span>

                        </div>

                    </div>


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            🛒
                        </div>

                        <div>

                            <strong>
                                {analytics.totalBuyers}
                            </strong>

                            <span>
                                Total Buyers
                            </span>

                        </div>

                    </div>


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            🌾
                        </div>

                        <div>

                            <strong>
                                {analytics.totalCrops}
                            </strong>

                            <span>
                                Crop Listings
                            </span>

                        </div>

                    </div>


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            📦
                        </div>

                        <div>

                            <strong>
                                {analytics.totalOrders}
                            </strong>

                            <span>
                                Total Orders
                            </span>

                        </div>

                    </div>


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            💰
                        </div>

                        <div>

                            <strong>
                                ₹{formatMoney(
                                    analytics.platformSales
                                )}
                            </strong>

                            <span>
                                Platform Sales
                            </span>

                        </div>

                    </div>


                    <div className="analytics-stat-card">

                        <div className="analytics-stat-icon">
                            ⭐
                        </div>

                        <div>

                            <strong>
                                {Number(
                                    analytics.averageRating
                                ).toFixed(2)}
                            </strong>

                            <span>
                                Average Rating
                            </span>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    ORDER STATUS
                ================================== */}

                <section className="analytics-section">

                    <div className="analytics-section-header">

                        <div>

                            <p>
                                ORDER PERFORMANCE
                            </p>

                            <h2>
                                Order Status
                            </h2>

                        </div>

                    </div>


                    <div className="order-status-grid">


                        {/* COMPLETED */}

                        <div className="order-status-card completed">

                            <div>
                                ✓
                            </div>

                            <strong>
                                {analytics.completedOrders}
                            </strong>

                            <span>
                                Completed
                            </span>

                        </div>


                        {/* PENDING */}

                        <div className="order-status-card pending">

                            <div>
                                ⏳
                            </div>

                            <strong>
                                {analytics.pendingOrders}
                            </strong>

                            <span>
                                Pending
                            </span>

                        </div>


                        {/* ACCEPTED */}

                        <div className="order-status-card accepted">

                            <div>
                                ✓
                            </div>

                            <strong>
                                {analytics.acceptedOrders}
                            </strong>

                            <span>
                                Accepted
                            </span>

                        </div>


                        {/* REJECTED */}

                        <div className="order-status-card rejected">

                            <div>
                                ✕
                            </div>

                            <strong>
                                {analytics.rejectedOrders}
                            </strong>

                            <span>
                                Rejected
                            </span>

                        </div>


                        {/* CANCELLED */}

                        <div className="order-status-card cancelled">

                            <div>
                                —
                            </div>

                            <strong>
                                {analytics.cancelledOrders}
                            </strong>

                            <span>
                                Cancelled
                            </span>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    PLATFORM OVERVIEW
                ================================== */}

                <section className="analytics-section">

                    <div className="analytics-section-header">

                        <div>

                            <p>
                                PLATFORM OVERVIEW
                            </p>

                            <h2>
                                SmartFarm Activity
                            </h2>

                        </div>

                    </div>


                    <div className="analytics-overview-grid">


                        <div className="analytics-overview-card">

                            <div className="overview-icon">
                                👨‍🌾
                            </div>

                            <div>

                                <small>
                                    Farmers
                                </small>

                                <strong>
                                    {analytics.totalFarmers}
                                </strong>

                                <span>
                                    Registered farmers
                                </span>

                            </div>

                        </div>


                        <div className="analytics-overview-card">

                            <div className="overview-icon">
                                🛒
                            </div>

                            <div>

                                <small>
                                    Buyers
                                </small>

                                <strong>
                                    {analytics.totalBuyers}
                                </strong>

                                <span>
                                    Registered buyers
                                </span>

                            </div>

                        </div>


                        <div className="analytics-overview-card">

                            <div className="overview-icon">
                                🌱
                            </div>

                            <div>

                                <small>
                                    Marketplace
                                </small>

                                <strong>
                                    {analytics.totalCrops}
                                </strong>

                                <span>
                                    Crop listings
                                </span>

                            </div>

                        </div>


                        <div className="analytics-overview-card">

                            <div className="overview-icon">
                                📦
                            </div>

                            <div>

                                <small>
                                    Orders
                                </small>

                                <strong>
                                    {analytics.totalOrders}
                                </strong>

                                <span>
                                    Total orders
                                </span>

                            </div>

                        </div>

                    </div>

                </section>


            </main>

        </>

    );

}


export default AdminAnalytics;