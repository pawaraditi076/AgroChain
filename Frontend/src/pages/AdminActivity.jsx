import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";

import { useToast } from "../components/ToastProvider";

import "../styles/adminActivity.css";


function AdminActivity() {

    const navigate = useNavigate();

    const {
        error: errorToast
    } = useToast();


    const [activities, setActivities] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    // ==========================================
    // FETCH ACTIVITY
    // ==========================================

    const fetchActivity = async () => {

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


            const response =
                await API.get(

                    "/admin/activity",

                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }

                );


            console.log(
                "All Admin Activity:",
                response.data
            );


            if (
                response.data.success
            ) {

                setActivities(
                    response.data.data || []
                );

            } else {

                const message =
                    response.data.message ||
                    "Unable to load platform activity.";

                setError(message);

                errorToast(message);

            }

        }

        catch (error) {

            console.error(
                "Activity Error:",
                error.response?.data ||
                error.message
            );


            const message =

                error.response?.data?.message ||

                "Unable to load platform activity.";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD
    // ==========================================

    useEffect(() => {

        fetchActivity();

    }, []);


    // ==========================================
    // ICON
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
    // ICON CLASS
    // ==========================================

    const getActivityClass = (
        type
    ) => {

        return `admin-activity-icon ${type}`;

    };


    // ==========================================
    // DATE
    // ==========================================

    const formatDate = (
        date
    ) => {

        if (!date) {

            return "-";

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
    // BACK
    // ==========================================

    const handleBack = () => {

        navigate("/admin");

    };


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="admin-activity-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <section className="admin-activity-header">

                    <div>

                        <button
                            type="button"
                            className="admin-activity-back"
                            onClick={handleBack}
                        >
                            ← Back to Dashboard
                        </button>


                        <p className="admin-activity-label">

                            PLATFORM MONITORING

                        </p>


                        <h1>

                            Recent Platform Activity

                        </h1>


                        <p>

                            Monitor the latest activity
                            across the SmartFarm platform.

                        </p>

                    </div>


                    <button
                        type="button"
                        className="admin-activity-refresh"
                        onClick={fetchActivity}
                    >
                        ↻ Refresh
                    </button>

                </section>



                {/* ==================================
                    ERROR
                ================================== */}

                {error && (

                    <div className="admin-activity-error">

                        ⚠️ {error}

                    </div>

                )}



                {/* ==================================
                    ACTIVITY COUNT
                ================================== */}

                {!loading &&
                    !error && (

                        <div className="admin-activity-summary">

                            <div>

                                <strong>
                                    {activities.length}
                                </strong>

                                <span>
                                    Recent Activities
                                </span>

                            </div>


                            <div>

                                <span>
                                    Latest platform updates
                                </span>

                            </div>

                        </div>

                    )}



                {/* ==================================
                    LOADING
                ================================== */}

                {loading ? (

                    <div className="admin-activity-loading">

                        <div>
                            📊
                        </div>

                        <h3>
                            Loading activity...
                        </h3>

                        <p>
                            Fetching the latest
                            platform activity.
                        </p>

                    </div>

                ) : activities.length === 0 ? (

                    /* ==================================
                       EMPTY
                    ================================== */

                    <div className="admin-activity-empty">

                        <div>
                            📊
                        </div>

                        <h3>
                            No Platform Activity
                        </h3>

                        <p>
                            Activity will appear here
                            when users interact with
                            the SmartFarm platform.
                        </p>

                    </div>

                ) : (

                    /* ==================================
                       ACTIVITY LIST
                    ================================== */

                    <section className="admin-activity-list-section">

                        <div className="admin-activity-list">

                            {activities.map(
                                (
                                    activity,
                                    index
                                ) => (

                                    <div
                                        className="admin-activity-item"
                                        key={
                                            `${activity.activity_type}-${activity.reference_id}-${index}`
                                        }
                                    >


                                        {/* ICON */}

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



                                        {/* CONTENT */}

                                        <div className="admin-activity-content">

                                            <div className="admin-activity-title-row">

                                                <strong>

                                                    {
                                                        activity.title
                                                    }

                                                </strong>


                                                <span>

                                                    {
                                                        formatDate(
                                                            activity.activity_date
                                                        )
                                                    }

                                                </span>

                                            </div>


                                            <p>

                                                {
                                                    activity.message
                                                }

                                            </p>


                                            <small>

                                                Activity Type:{" "}

                                                {
                                                    activity.activity_type
                                                }

                                                {" • "}

                                                ID: #

                                                {
                                                    activity.reference_id
                                                }

                                            </small>

                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    </section>

                )}

            </main>

        </>

    );

}


export default AdminActivity;