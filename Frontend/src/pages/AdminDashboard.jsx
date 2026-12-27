import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";

import "../styles/dashboard.css";


function AdminDashboard() {

    const navigate = useNavigate();

    const { error: errorToast } = useToast();


    // ==========================================
    // ADMIN USER
    // ==========================================

    const user = JSON.parse(
        localStorage.getItem("user")
    );


    // ==========================================
    // DASHBOARD DATA
    // ==========================================

    const [dashboard, setDashboard] = useState({

        totalFarmers: 0,

        totalBuyers: 0,

        totalCrops: 0,

        totalOrders: 0,

        platformSales: 0,

        averageRating: 0

    });


    // ==========================================
    // ACTIVITY
    // ==========================================

    const [activities, setActivities] =
        useState([]);


    // ==========================================
    // LOADING
    // ==========================================

    const [loading, setLoading] =
        useState(true);


    const [activityLoading, setActivityLoading] =
        useState(true);


    // ==========================================
    // ERROR
    // ==========================================

    const [error, setError] =
        useState("");


    // ==========================================
    // TOKEN CONFIG
    // ==========================================

    const getAuthConfig = () => {

        const token =
            localStorage.getItem("token");


        return {

            headers: {

                Authorization:
                    `Bearer ${token}`

            }

        };

    };


    // ==========================================
    // FETCH DASHBOARD
    // ==========================================

    const fetchDashboard = async () => {

        try {

            const response =
                await API.get(

                    "/admin/dashboard",

                    getAuthConfig()

                );


            console.log(
                "Admin Dashboard:",
                response.data
            );


            if (
                response.data.success
            ) {

                setDashboard(
                    response.data.data
                );

            }

            else {

                const message =
                    response.data.message ||
                    "Unable to load dashboard.";

                setError(message);
                errorToast(message);

            }

        }

        catch (error) {

            console.error(

                "Admin Dashboard Error:",

                error.response?.data ||
                error.message

            );


            const message =
                error.response?.data?.message ||
                "Unable to load dashboard.";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // FETCH RECENT ACTIVITY
    // ==========================================

    const fetchActivity = async () => {

        try {

            setActivityLoading(true);


            const response =
                await API.get(

                    "/admin/activity",

                    getAuthConfig()

                );


            console.log(

                "Admin Activity:",

                response.data

            );


            if (
                response.data.success
            ) {

                setActivities(

                    response.data.data || []

                );

            }

            else {

                errorToast(
                    response.data.message ||
                    "Unable to load recent activity."
                );

            }

        }

        catch (error) {

            console.error(

                "Activity Error:",

                error.response?.data ||
                error.message

            );


            setActivities([]);


            errorToast(
                error.response?.data?.message ||
                "Unable to load recent activity."
            );

        }

        finally {

            setActivityLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD
    // ==========================================

    useEffect(() => {

        fetchDashboard();

        fetchActivity();


        // Refresh every 15 seconds

        const interval =
            setInterval(() => {

                fetchDashboard();

                fetchActivity();

            }, 15000);


        return () => {

            clearInterval(interval);

        };

    }, []);


    // ==========================================
    // LOGOUT
    // ==========================================

    const handleLogout = () => {

        localStorage.removeItem("token");

        localStorage.removeItem("user");

        localStorage.removeItem("farmer");

        window.location.href = "/";

    };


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
    // FORMAT ACTIVITY DATE
    // ==========================================

    const formatActivityDate = (
        date
    ) => {

        if (!date) {

            return "";

        }


        const activityDate =
            new Date(date);


        return activityDate.toLocaleString(

            "en-IN",

            {

                day: "2-digit",

                month: "short",

                hour: "2-digit",

                minute: "2-digit"

            }

        );

    };


    // ==========================================
    // ACTIVITY ICON
    // ==========================================

    const getActivityIcon = (
        type
    ) => {

        switch (type) {

            case "farmer":
                return "👨‍🌾";

            case "buyer":
                return "🛒";

            case "crop":
                return "🌾";

            case "order":
                return "📦";

            case "rating":
                return "⭐";

            default:
                return "📊";

        }

    };


    // ==========================================
    // ACTIVITY CLASS
    // ==========================================

    const getActivityClass = (
        type
    ) => {

        return `activity-icon ${type}`;

    };


    // ==========================================
    // VIEW ACTIVITY
    // ==========================================

    const handleActivityClick = (
        activity
    ) => {

        if (
            activity.activity_type ===
            "order"
        ) {

            navigate(
                `/admin/orders/${activity.reference_id}`
            );

        }

        else if (
            activity.activity_type ===
            "farmer"
        ) {

            navigate(
                `/admin/farmers/${activity.reference_id}`
            );

        }

        else if (
            activity.activity_type ===
            "buyer"
        ) {

            navigate(
                `/admin/buyers/${activity.reference_id}`
            );

        }

    };


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="dashboard-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <div className="dashboard-header">

                    <div>

                        <p className="dashboard-title">

                            👤 ADMIN DASHBOARD

                        </p>


                        <h1>

                            Welcome,{" "}

                            {
                                user?.full_name ||
                                "Admin"
                            }!

                        </h1>


                        <p className="subtitle">

                            Manage and monitor the
                            SmartFarm platform

                        </p>

                    </div>


                    {/* NOTIFICATION */}

                    <button

                        type="button"

                        className="admin-notification-btn"

                        onClick={() =>
                            navigate(
                                "/admin/notifications"
                            )
                        }

                    >

                        🔔 Notifications

                    </button>

                </div>



                {/* ==================================
                    ERROR
                ================================== */}

                {error && (

                    <div className="admin-dashboard-error">

                        ⚠️ {error}

                    </div>

                )}



                {/* ==================================
                    PLATFORM STATISTICS
                ================================== */}

                <div className="dashboard-cards">


                    {/* FARMERS */}

                    <div
                        className="dashboard-card clickable"
                        onClick={() =>
                            navigate(
                                "/admin/farmers"
                            )
                        }
                    >

                        <div className="card-icon green">
                            🌱
                        </div>

                        <h2>

                            {loading
                                ? "..."
                                : dashboard.totalFarmers
                            }

                        </h2>

                        <p>
                            Total Farmers
                        </p>

                        <span className="card-link">
                            View Farmers →
                        </span>

                    </div>



                    {/* BUYERS */}

                    <div
                        className="dashboard-card clickable"
                        onClick={() =>
                            navigate(
                                "/admin/buyers"
                            )
                        }
                    >

                        <div className="card-icon blue">
                            🛒
                        </div>

                        <h2>

                            {loading
                                ? "..."
                                : dashboard.totalBuyers
                            }

                        </h2>

                        <p>
                            Total Buyers
                        </p>

                        <span className="card-link">
                            View Buyers →
                        </span>

                    </div>



                    {/* CROPS */}

                    <div
                        className="dashboard-card clickable"
                        onClick={() =>
                            navigate(
                                "/admin/crops"
                            )
                        }
                    >

                        <div className="card-icon yellow">
                            🌾
                        </div>

                        <h2>

                            {loading
                                ? "..."
                                : dashboard.totalCrops
                            }

                        </h2>

                        <p>
                            Total Crop Listings
                        </p>

                        <span className="card-link">
                              View Crop Listings →
                        </span>

                    </div>



                    {/* SALES */}

                    <div
                        className="dashboard-card clickable"
                        onClick={() =>
                            navigate(
                                "/admin/analytics"
                            )
                        }
                    >

                        <div className="card-icon purple">
                            📊
                        </div>

                        <h2>

                            ₹
                            {
                                loading
                                    ? "..."
                                    : formatMoney(
                                        dashboard.platformSales
                                    )
                            }

                        </h2>

                        <p>
                            Platform Sales
                        </p>

                        <span className="card-link">
                             View Analytics →
                        </span>

                    </div>

                </div>



                {/* ==================================
                    PLATFORM MANAGEMENT
                ================================== */}

                <section className="dashboard-section">

                    <h2>
                        Platform Management
                    </h2>


                    <div className="admin-actions">


                        {/* FARMERS */}

                        <div className="admin-action-card">

                            <span>
                                👨‍🌾
                            </span>

                            <h3>
                                Farmer Management
                            </h3>

                            <p>
                                View registered farmers,
                                crops and farmer activity.
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/admin/farmers"
                                    )
                                }
                            >
                                View Farmers
                            </button>

                        </div>



                        {/* BUYERS */}

                        <div className="admin-action-card">

                            <span>
                                🛒
                            </span>

                            <h3>
                                Buyer Management
                            </h3>

                            <p>
                                View buyers, saved addresses
                                and order history.
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/admin/buyers"
                                    )
                                }
                            >
                                View Buyers
                            </button>

                        </div>



                        {/* ANALYTICS */}

                        <div className="admin-action-card">

                            <span>
                                📈
                            </span>

                            <h3>
                                Platform Analytics
                            </h3>

                            <p>
                                View users, crops,
                                orders and sales.
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/admin/analytics"
                                    )
                                }
                            >
                                View Analytics
                            </button>

                        </div>



                        {/* GOVERNMENT */}

                        <div className="admin-action-card">

                            <span>
                                🏛️
                            </span>

                            <h3>
                                Government Services
                            </h3>

                            <p>
                                Manage government schemes
                                and information.
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/admin/government"
                                    )
                                }
                            >
                                Manage Services
                            </button>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    RECENT PLATFORM ACTIVITY
                ================================== */}

                <section className="dashboard-section">


                    <div className="activity-section-header">

                        <div>

                            <h2>
                                Recent Platform Activity
                            </h2>

                            <p>
                                Latest activity across
                                the SmartFarm platform.
                            </p>

                        </div>


                        <button
                            type="button"
                            className="view-all-activity-btn"
                            onClick={() =>
                                navigate(
                                    "/admin/activity"
                                )
                            }
                        >
                            View All →
                        </button>

                    </div>



                    {/* LOADING */}

                    {activityLoading ? (

                        <div className="activity-loading">

                            📊

                            <p>
                                Loading recent activity...
                            </p>

                        </div>

                    ) : activities.length === 0 ? (

                        /* EMPTY */

                        <div className="empty-dashboard">

                            <span>
                                📊
                            </span>

                            <p>
                                No platform activity yet.
                            </p>

                        </div>

                    ) : (

                        /* ACTIVITY LIST */

                        <div className="activity-list">

                            {activities
                                .slice(0, 8)
                                .map(
                                    (
                                        activity,
                                        index
                                    ) => (

                                        <div
                                            className="activity-item"
                                            key={
                                                `${activity.activity_type}-${activity.reference_id}-${index}`
                                            }
                                            onClick={() =>
                                                handleActivityClick(
                                                    activity
                                                )
                                            }
                                        >

                                            <div
                                                className={
                                                    getActivityClass(
                                                        activity.activity_type
                                                    )
                                                }
                                            >

                                                {
                                                    getActivityIcon(
                                                        activity.activity_type
                                                    )
                                                }

                                            </div>


                                            <div className="activity-content">

                                                <strong>
                                                    {
                                                        activity.title
                                                    }
                                                </strong>

                                                <p>
                                                    {
                                                        activity.message
                                                    }
                                                </p>

                                            </div>


                                            <span className="activity-date">

                                                {
                                                    formatActivityDate(
                                                        activity.activity_date
                                                    )
                                                }

                                            </span>

                                        </div>

                                    )
                                )}

                        </div>

                    )}

                </section>


            </main>

        </>

    );

}


export default AdminDashboard;