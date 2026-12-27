import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../services/api";

import Navbar from "../components/Navbar";
import { useToast } from "../components/ToastProvider";

import "../styles/notifications.css";


function Notifications() {

    const navigate =
        useNavigate();

    const {
        success,
        error: errorToast
    } = useToast();


    const [notifications, setNotifications] =
        useState([]);


    const [loading, setLoading] =
        useState(true);


    const [error, setError] =
        useState("");


    // ==========================================
    // AUTH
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
    // FETCH
    // ==========================================

    const fetchNotifications = async () => {

        try {

            setLoading(true);

            setError("");


            const response =
                await API.get(

                    "/notifications",

                    getAuthConfig()

                );


            if (
                response.data?.success
            ) {

                setNotifications(
                    response.data.data || []
                );

            } else {

                const message =
                    response.data?.message ||
                    "Unable to load notifications.";

                setError(message);
                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Notifications Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Unable to load notifications.";

            setError(message);
            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD + REFRESH
    // ==========================================

    useEffect(() => {

        fetchNotifications();


        const interval =
            setInterval(
                fetchNotifications,
                10000
            );


        return () => {

            clearInterval(interval);

        };

    }, []);


    // ==========================================
    // MARK ONE READ
    // ==========================================

    const markAsRead = async (
        notification
    ) => {

        try {

            if (
                !notification.is_read
            ) {

                const response = await API.put(

                    `/notifications/${notification.notification_id}/read`,

                    {},

                    getAuthConfig()

                );


                if (response.data?.success) {

                    setNotifications(
                        previous =>
                            previous.map(
                                item =>
                                    item.notification_id ===
                                    notification.notification_id

                                        ? {
                                            ...item,
                                            is_read: 1
                                        }

                                        : item
                            )
                    );

                    success(
                        "Notification marked as read."
                    );

                } else {

                    errorToast(
                        response.data?.message ||
                        "Failed to mark notification as read."
                    );

                }

            }

        }

        catch (err) {

            console.error(
                "Mark Read Error:",
                err.response?.data ||
                err.message
            );

            errorToast(
                err.response?.data?.message ||
                "Failed to mark notification as read."
            );

        }

    };


    // ==========================================
    // MARK ALL READ
    // ==========================================

    const markAllAsRead = async () => {

        try {

            const response = await API.put(

                "/notifications/read-all",

                {},

                getAuthConfig()

            );


            if (response.data?.success) {

                setNotifications(
                    previous =>
                        previous.map(
                            item => ({
                                ...item,
                                is_read: 1
                            })
                        )
                );

                success(
                    "All notifications marked as read."
                );

            } else {

                errorToast(
                    response.data?.message ||
                    "Failed to mark all notifications as read."
                );

            }

        }

        catch (err) {

            console.error(
                "Mark All Read Error:",
                err.response?.data ||
                err.message
            );

            errorToast(
                err.response?.data?.message ||
                "Failed to mark all notifications as read."
            );

        }

    };


    // ==========================================
    // ICON
    // ==========================================

    const getIcon = (type) => {

        switch (type) {

            case "order_placed":
                return "📦";

            case "order_accepted":
                return "✅";

            case "order_rejected":
                return "❌";

            case "order_completed":
                return "🎉";

            case "rating_received":
                return "⭐";

            case "crop_added":
                return "🌱";

            case "crop_updated":
                return "✏️";

            default:
                return "🔔";

        }

    };


    // ==========================================
    // DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {
            return "";
        }


        return new Date(date)
            .toLocaleString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

    };


    // ==========================================
    // UNREAD COUNT
    // ==========================================

    const unreadCount =
        notifications.filter(
            notification =>
                !Boolean(
                    notification.is_read
                )
        ).length;


    return (

        <>

            <Navbar />


            <main className="notifications-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <section className="notifications-header">

                    <div>

                        <span className="notifications-label">

                            SMARTFARM

                        </span>


                        <h1>

                            Notifications

                        </h1>


                        <p>

                            Stay updated about your
                            orders, reviews and farming
                            activity.

                        </p>

                    </div>


                    {unreadCount > 0 && (

                        <div className="unread-badge">

                            {unreadCount}

                            {" "}

                            Unread

                        </div>

                    )}

                </section>



                {/* ==================================
                    ACTIONS
                ================================== */}

                {notifications.length > 0 && (

                    <div className="notifications-actions">

                        <button
                            type="button"
                            onClick={
                                markAllAsRead
                            }
                        >

                            ✓ Mark All as Read

                        </button>

                    </div>

                )}



                {/* ==================================
                    LOADING
                ================================== */}

                {loading ? (

                    <div className="notifications-empty">

                        <div className="notifications-empty-icon">

                            🔔

                        </div>

                        <h3>

                            Loading notifications...

                        </h3>

                        <p>

                            Please wait.

                        </p>

                    </div>

                ) : error ? (


                    /* ==================================
                       ERROR
                    ================================== */

                    <div className="notifications-empty">

                        <div className="notifications-empty-icon">

                            ⚠️

                        </div>

                        <h3>

                            Unable to Load Notifications

                        </h3>

                        <p>

                            {error}

                        </p>


                        <button
                            type="button"
                            onClick={
                                fetchNotifications
                            }
                        >

                            Try Again

                        </button>

                    </div>

                ) : notifications.length === 0 ? (


                    /* ==================================
                       EMPTY
                    ================================== */

                    <div className="notifications-empty">

                        <div className="notifications-empty-icon">

                            🔔

                        </div>


                        <h3>

                            No Notifications Yet

                        </h3>


                        <p>

                            New order and account
                            updates will appear here.

                        </p>

                    </div>

                ) : (


                    /* ==================================
                       LIST
                    ================================== */

                    <section className="notification-list">

                        {notifications.map(
                            notification => (

                                <article

                                    key={
                                        notification.notification_id
                                    }

                                    className={

                                        `notification-card ${
                                            notification.is_read
                                                ? "read"
                                                : "unread"
                                        }`

                                    }

                                    onClick={() =>
                                        markAsRead(
                                            notification
                                        )
                                    }

                                >

                                    <div className="notification-icon">

                                        {
                                            getIcon(
                                                notification.type
                                            )
                                        }

                                    </div>


                                    <div className="notification-content">

                                        <div className="notification-top">

                                            <h3>

                                                {
                                                    notification.title
                                                }

                                            </h3>


                                            {!notification.is_read && (

                                                <span className="new-dot">

                                                    NEW

                                                </span>

                                            )}

                                        </div>


                                        <p>

                                            {
                                                notification.message
                                            }

                                        </p>


                                        <small>

                                            {
                                                formatDate(
                                                    notification.created_at
                                                )
                                            }

                                            {notification.order_id && (

                                                <span>

                                                    {" "}• Order #

                                                    {
                                                        notification.order_id
                                                    }

                                                </span>

                                            )}

                                        </small>

                                    </div>

                                </article>

                            )
                        )}

                    </section>

                )}

            </main>

        </>

    );

}


export default Notifications;