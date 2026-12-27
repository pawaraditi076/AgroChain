import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import { useToast } from "../components/ToastProvider";

import "../styles/adminNotifications.css";


function AdminNotifications() {

    const navigate = useNavigate();

    const {
        success,
        error: errorToast
    } = useToast();


    const [notifications, setNotifications] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    // ==========================================
    // GET TOKEN
    // ==========================================

    const getToken = () => {

        return localStorage.getItem("token");

    };


    // ==========================================
    // FETCH NOTIFICATIONS
    // ==========================================

    const fetchNotifications = async () => {

        try {

            setLoading(true);

            setError("");

            const token = getToken();


            if (!token) {

                const message =
                    "Authentication token not found. Please login again.";

                setError(message);

                errorToast(message);

                setLoading(false);

                return;

            }


            const response = await fetch(
                "http://localhost:5000/api/notifications",
                {
                    method: "GET",

                    headers: {

                        "Content-Type": "application/json",

                        Authorization:
                            `Bearer ${token}`

                    }

                }
            );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Failed to fetch notifications"
                );

            }


            setNotifications(
                result.data || []
            );

        }

        catch (err) {

            console.error(
                "Admin Notifications Error:",
                err
            );


            const message =
                err.message ||
                "Unable to load notifications";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD NOTIFICATIONS
    // ==========================================

    useEffect(() => {

        fetchNotifications();

    }, []);


    // ==========================================
    // UNREAD COUNT
    // ==========================================

    const unreadCount =
        notifications.filter(
            notification =>
                Number(notification.is_read) === 0
        ).length;


    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {

            return "";

        }


        const formattedDate =
            new Date(date).toLocaleString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );


        return formattedDate;

    };


    // ==========================================
    // GET NOTIFICATION ICON
    // ==========================================

    const getNotificationIcon = (type) => {

        if (!type) {

            return "🔔";

        }


        // ORDER NOTIFICATIONS

        if (type.includes("order")) {

            if (
                type.includes("completed")
            ) {

                return "🎉";

            }


            if (
                type.includes("accepted")
            ) {

                return "✅";

            }


            if (
                type.includes("rejected")
            ) {

                return "❌";

            }


            return "📦";

        }


        // RATING

        if (
            type.includes("rating")
        ) {

            return "⭐";

        }


        // FARMER

        if (
            type.includes("farmer")
        ) {

            return "👨‍🌾";

        }


        // BUYER

        if (
            type.includes("buyer")
        ) {

            return "🛒";

        }


        // GOVERNMENT

        if (
            type.includes("government")
        ) {

            return "🏛️";

        }


        return "🔔";

    };


    // ==========================================
    // MARK ONE NOTIFICATION AS READ
    // ==========================================

    const markAsRead = async (
        notificationId
    ) => {

        try {

            const token = getToken();


            if (!token) {

                const message =
                    "Authentication token not found. Please login again.";

                errorToast(message);

                return;

            }


            const response = await fetch(

                `http://localhost:5000/api/notifications/${notificationId}/read`,

                {
                    method: "PUT",

                    headers: {

                        "Content-Type":
                            "application/json",

                        Authorization:
                            `Bearer ${token}`

                    }

                }

            );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Failed to mark notification as read"
                );

            }


            // Update only selected notification

            setNotifications(
                previousNotifications =>

                    previousNotifications.map(
                        notification =>

                            Number(
                                notification.notification_id
                            ) ===
                            Number(notificationId)

                                ? {
                                    ...notification,
                                    is_read: 1
                                }

                                : notification
                    )

            );


            success(
                "Notification marked as read."
            );

        }

        catch (err) {

            console.error(
                "Mark Notification Read Error:",
                err
            );


            errorToast(
                err.message ||
                "Failed to mark notification as read"
            );

        }

    };


    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    const markAllAsRead = async () => {

        if (
            unreadCount === 0
        ) {

            return;

        }


        try {

            const token = getToken();


            if (!token) {

                const message =
                    "Authentication token not found. Please login again.";

                errorToast(message);

                return;

            }


            const response = await fetch(

                "http://localhost:5000/api/notifications/read-all",

                {
                    method: "PUT",

                    headers: {

                        "Content-Type":
                            "application/json",

                        Authorization:
                            `Bearer ${token}`

                    }

                }

            );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Failed to mark all notifications as read"
                );

            }


            // Mark every notification as read

            setNotifications(
                previousNotifications =>

                    previousNotifications.map(
                        notification => ({
                            ...notification,
                            is_read: 1
                        })
                    )

            );


            success(
                "All notifications marked as read."
            );

        }

        catch (err) {

            console.error(
                "Mark All Notifications Error:",
                err
            );


            errorToast(
                err.message ||
                "Failed to mark all notifications as read"
            );

        }

    };


    // ==========================================
    // GO TO DASHBOARD
    // ==========================================

    const goToDashboard = () => {

        navigate("/admin");

    };


    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {

        return (

            <>

                <Navbar />

                <main className="admin-notifications-page">

                    <div className="admin-notification-loading">

                        <div className="admin-notification-loader">
                        </div>

                        <h3>
                            Loading notifications...
                        </h3>

                        <p>
                            Please wait.
                        </p>

                    </div>

                </main>

            </>

        );

    }


    // ==========================================
    // MAIN UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="admin-notifications-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <section className="admin-notifications-header">

                    <div>

                        <p className="admin-notification-label">

                            🛡️ ADMIN PANEL

                        </p>


                        <h1>

                            Notifications

                        </h1>


                        <p>

                            Stay updated about activity
                            across the SmartFarm platform.

                        </p>

                    </div>


                    {/* UNREAD COUNT */}

                    {unreadCount > 0 && (

                        <div className="admin-unread-badge">

                            {unreadCount}{" "}

                            {unreadCount === 1
                                ? "Unread"
                                : "Unread"}

                        </div>

                    )}

                </section>



                {/* ==================================
                    ACTION BAR
                ================================== */}

                <div className="admin-notification-actions">


                    {/* BACK TO DASHBOARD */}

                    <button
                        type="button"
                        className="admin-back-btn"
                        onClick={goToDashboard}
                    >

                        ← Back to Dashboard

                    </button>


                    {/* MARK ALL AS READ */}

                    <button
                        type="button"
                        className="admin-mark-all-btn"
                        onClick={markAllAsRead}
                        disabled={
                            unreadCount === 0
                        }
                    >

                        ✓ Mark All as Read

                    </button>

                </div>



                {/* ==================================
                    ERROR
                ================================== */}

                {error && (

                    <div className="admin-notification-error">

                        <span>
                            ⚠️ {error}
                        </span>


                        <button
                            type="button"
                            onClick={
                                fetchNotifications
                            }
                        >

                            Retry

                        </button>

                    </div>

                )}



                {/* ==================================
                    EMPTY STATE
                ================================== */}

                {!error &&
                    notifications.length === 0 && (

                        <div className="admin-notification-empty">

                            <div className="admin-empty-icon">

                                🔔

                            </div>


                            <h2>

                                No Notifications Yet

                            </h2>


                            <p>

                                New platform activity
                                will appear here.

                            </p>

                        </div>

                    )}



                {/* ==================================
                    NOTIFICATION LIST
                ================================== */}

                {!error &&
                    notifications.length > 0 && (

                        <section className="admin-notification-list">

                            {notifications.map(
                                notification => {

                                    const isUnread =
                                        Number(
                                            notification.is_read
                                        ) === 0;


                                    return (

                                        <div
                                            key={
                                                notification.notification_id
                                            }

                                            className={
                                                `admin-notification-card ${
                                                    isUnread
                                                        ? "unread"
                                                        : ""
                                                }`
                                            }

                                            onClick={() => {

                                                if (
                                                    isUnread
                                                ) {

                                                    markAsRead(
                                                        notification.notification_id
                                                    );

                                                }

                                            }}

                                        >


                                            {/* ==================================
                                                ICON
                                            ================================== */}

                                            <div className="admin-notification-icon">

                                                {
                                                    getNotificationIcon(
                                                        notification.type
                                                    )
                                                }

                                            </div>



                                            {/* ==================================
                                                CONTENT
                                            ================================== */}

                                            <div className="admin-notification-content">


                                                {/* TITLE */}

                                                <div className="admin-notification-title-row">

                                                    <h3>

                                                        {
                                                            notification.title
                                                        }

                                                    </h3>


                                                    {/* NEW BADGE */}

                                                    {isUnread && (

                                                        <span className="admin-new-badge">

                                                            NEW

                                                        </span>

                                                    )}

                                                </div>



                                                {/* MESSAGE */}

                                                <p className="admin-notification-message">

                                                    {
                                                        notification.message
                                                    }

                                                </p>



                                                {/* DATE */}

                                                <div className="admin-notification-meta">

                                                    <span>

                                                        {
                                                            formatDate(
                                                                notification.created_at
                                                            )
                                                        }

                                                    </span>


                                                    {/* ORDER ID */}

                                                    {notification.order_id && (

                                                        <>

                                                            <span>
                                                                •
                                                            </span>

                                                            <span>

                                                                Order #

                                                                {
                                                                    notification.order_id
                                                                }

                                                            </span>

                                                        </>

                                                    )}

                                                </div>

                                            </div>



                                            {/* ==================================
                                                UNREAD DOT
                                            ================================== */}

                                            {isUnread && (

                                                <div className="admin-unread-dot">
                                                </div>

                                            )}

                                        </div>

                                    );

                                }

                            )}

                        </section>

                    )}

            </main>

        </>

    );

}


export default AdminNotifications;