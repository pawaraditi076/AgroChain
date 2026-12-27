import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import FarmerTable from "../components/Admin/FarmerTable";

import API from "../services/api";
import { useToast } from "../components/ToastProvider";

import "../styles/adminFarmers.css";


function AdminFarmers() {

    // ==========================================
    // NAVIGATION
    // ==========================================

    const navigate = useNavigate();

    const { error: errorToast } = useToast();


    // ==========================================
    // FARMERS
    // ==========================================

    const [farmers, setFarmers] =
        useState([]);


    // ==========================================
    // LOADING
    // ==========================================

    const [loading, setLoading] =
        useState(true);


    // ==========================================
    // ERROR
    // ==========================================

    const [error, setError] =
        useState("");


    // ==========================================
    // SEARCH
    // ==========================================

    const [search, setSearch] =
        useState("");


    // ==========================================
    // GET TOKEN
    // ==========================================

    const getToken = () => {

        return localStorage.getItem("token");

    };


    // ==========================================
    // FETCH FARMERS
    // ==========================================

    const fetchFarmers = async () => {

        try {

            setLoading(true);

            setError("");


            const token =
                getToken();


            if (!token) {

                const message =
                    "Authentication token not found.";

                setError(message);
                errorToast(message);

                return;

            }


            const response =
                await API.get(

                    "/admin/farmers",

                    {
                        headers: {

                            Authorization:
                                `Bearer ${token}`

                        }

                    }

                );


            console.log(
                "Admin Farmers:",
                response.data
            );


            if (
                response.data.success
            ) {

                setFarmers(
                    response.data.data || []
                );

            }

            else {

                setFarmers([]);

                const message =
                    response.data.message ||
                    "Failed to load farmers.";

                setError(message);
                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Admin Farmers Error:",
                err.response?.data ||
                err.message
            );


            setFarmers([]);


            const message =
                err.response?.data?.message ||
                "Unable to load farmers.";


            setError(message);
            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD
    // ==========================================

    useEffect(() => {

        fetchFarmers();


        // Refresh every 15 seconds

        const refreshInterval =
            setInterval(() => {

                fetchFarmers();

            }, 15000);


        return () => {

            clearInterval(
                refreshInterval
            );

        };

    }, []);


    // ==========================================
    // SEARCH FILTER
    // ==========================================

    const filteredFarmers =
        useMemo(() => {

            const value =
                search
                    .trim()
                    .toLowerCase();


            if (!value) {

                return farmers;

            }


            return farmers.filter(
                (farmer) => {

                    return (

                        String(
                            farmer.user_id
                        )
                            .toLowerCase()
                            .includes(value)

                        ||

                        farmer.full_name
                            ?.toLowerCase()
                            .includes(value)

                        ||

                        farmer.email
                            ?.toLowerCase()
                            .includes(value)

                        ||

                        farmer.phone
                            ?.toLowerCase()
                            .includes(value)

                        ||

                        farmer.village
                            ?.toLowerCase()
                            .includes(value)

                    );

                }
            );

        }, [
            farmers,
            search
        ]);


    // ==========================================
    // VIEW FARMER
    // ==========================================

    const handleViewFarmer = (
        farmer
    ) => {

        navigate(
            `/admin/farmers/${farmer.user_id}`
        );

    };


    // ==========================================
    // BACK TO DASHBOARD
    // ==========================================

    const handleBack = () => {

        navigate("/admin");

    };


    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (
        date
    ) => {

        if (!date) {

            return "-";

        }


        return new Date(date)
            .toLocaleDateString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                }
            );

    };


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="admin-farmers-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <section className="admin-farmers-header">


                    <div>

                        <button

                            type="button"

                            className="admin-back-btn"

                            onClick={
                                handleBack
                            }

                        >

                            ← Back to Dashboard

                        </button>


                        <p className="admin-page-label">

                            ADMINISTRATION

                        </p>


                        <h1>

                            Farmer Management

                        </h1>


                        <p className="admin-page-subtitle">

                            View and manage farmers
                            registered on the SmartFarm platform.

                        </p>

                    </div>


                    {/* FARMER COUNT */}

                    <div className="admin-farmer-count">

                        <strong>

                            {farmers.length}

                        </strong>

                        <span>

                            {farmers.length === 1
                                ? "Farmer"
                                : "Farmers"}

                        </span>

                    </div>

                </section>



                {/* ==================================
                    SEARCH
                ================================== */}

                <section className="admin-farmers-toolbar">


                    <div className="admin-farmer-search">

                        <span>
                            🔍
                        </span>


                        <input

                            type="text"

                            placeholder=
                                "Search by name, email, phone, village or ID..."

                            value={search}

                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }

                        />

                    </div>


                    <button

                        type="button"

                        className="admin-refresh-btn"

                        onClick={
                            fetchFarmers
                        }

                        disabled={
                            loading
                        }

                    >

                        ↻ Refresh

                    </button>

                </section>



                {/* ==================================
                    ERROR
                ================================== */}

                {error && (

                    <div className="admin-farmers-error">

                        ⚠️ {error}

                    </div>

                )}



                {/* ==================================
                    RESULTS INFO
                ================================== */}

                {!loading && !error && (

                    <div className="admin-farmer-results">

                        Showing{" "}

                        <strong>
                            {filteredFarmers.length}
                        </strong>

                        {" "}of{" "}

                        <strong>
                            {farmers.length}
                        </strong>

                        {" "}farmers

                    </div>

                )}



                {/* ==================================
                    LOADING
                ================================== */}

                {loading ? (

                    <div className="admin-farmers-empty">

                        <div className="admin-farmers-empty-icon">

                            👨‍🌾

                        </div>


                        <h3>

                            Loading farmers...

                        </h3>


                        <p>

                            Please wait while
                            we fetch the farmer list.

                        </p>

                    </div>

                ) : filteredFarmers.length === 0 ? (

                    /* ==================================
                       EMPTY
                    ================================== */

                    <div className="admin-farmers-empty">

                        <div className="admin-farmers-empty-icon">

                            🔍

                        </div>


                        <h3>

                            No Farmers Found

                        </h3>


                        <p>

                            No farmer matches
                            your search.

                        </p>


                        {search && (

                            <button

                                type="button"

                                className="admin-clear-search"

                                onClick={() =>
                                    setSearch("")
                                }

                            >

                                Clear Search

                            </button>

                        )}

                    </div>

                ) : (

                    /* ==================================
                       FARMER TABLE
                    ================================== */

                    <FarmerTable

                        farmers={
                            filteredFarmers
                        }

                        onView={
                            handleViewFarmer
                        }

                        formatDate={
                            formatDate
                        }

                    />

                )}

            </main>

        </>

    );

}


export default AdminFarmers;