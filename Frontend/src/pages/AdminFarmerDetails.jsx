import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";

import "../styles/adminFarmerDetails.css";


function AdminFarmerDetails() {

    // ==========================================
    // ROUTE
    // ==========================================

    const { id } = useParams();

    const navigate = useNavigate();

    const { error: errorToast } = useToast();


    // ==========================================
    // STATE
    // ==========================================

    const [farmer, setFarmer] =
        useState(null);

    const [crops, setCrops] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    // ==========================================
    // FETCH FARMER DETAILS
    // ==========================================

    const fetchFarmer = async () => {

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

                    `/admin/farmers/${id}`,

                    {
                        headers: {

                            Authorization:
                                `Bearer ${token}`

                        }

                    }

                );


            console.log(
                "Farmer Details:",
                response.data
            );


            if (
                response.data.success
            ) {

                setFarmer(
                    response.data.data?.farmer ||
                    null
                );


                setCrops(
                    response.data.data?.crops ||
                    []
                );

            }

            else {

                const message =
                    response.data.message ||
                    "Unable to load farmer.";

                setError(message);
                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Farmer Details Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Unable to load farmer details.";


            setError(message);
            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD DATA
    // ==========================================

    useEffect(() => {

        fetchFarmer();

    }, [id]);


    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {

            return "-";

        }


        return new Date(date)
            .toLocaleDateString(

                "en-IN",

                {

                    day: "2-digit",

                    month: "long",

                    year: "numeric"

                }

            );

    };


    // ==========================================
    // FORMAT PRICE
    // ==========================================

    const formatPrice = (price) => {

        const value =
            Number(price) || 0;


        return value.toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            }
        );

    };


    // ==========================================
    // FORMAT QUANTITY
    // ==========================================

    const formatQuantity = (
        quantity
    ) => {

        const value =
            Number(quantity) || 0;


        return value.toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            }
        );

    };


    // ==========================================
    // STATUS TEXT
    // ==========================================

    const getStatusText = (
        status
    ) => {

        if (!status) {

            return "Unknown";

        }


        return (
            status.charAt(0).toUpperCase() +
            status.slice(1)
        );

    };


    // ==========================================
    // STATUS CLASS
    // ==========================================

    const getStatusClass = (
        status
    ) => {

        if (
            status === "active"
        ) {

            return "active";

        }


        if (
            status === "sold"
        ) {

            return "sold";

        }


        if (
            status === "inactive"
        ) {

            return "inactive";

        }


        return "inactive";

    };


    // ==========================================
    // BACK
    // ==========================================

    const handleBack = () => {

        navigate(
            "/admin/farmers"
        );

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <>

                <Navbar />


                <main className="admin-farmer-details-page">

                    <div className="admin-farmer-details-loading">

                        <div className="details-loading-icon">

                            👨‍🌾

                        </div>


                        <h3>

                            Loading farmer details...

                        </h3>


                        <p>

                            Please wait while we
                            fetch the farmer information.

                        </p>

                    </div>

                </main>

            </>

        );

    }


    // ==========================================
    // ERROR
    // ==========================================

    if (
        error ||
        !farmer
    ) {

        return (

            <>

                <Navbar />


                <main className="admin-farmer-details-page">

                    <div className="admin-farmer-details-error">

                        <div className="details-error-icon">

                            ⚠️

                        </div>


                        <h2>

                            Farmer Not Found

                        </h2>


                        <p>

                            {
                                error ||
                                "The requested farmer could not be found."
                            }

                        </p>


                        <button
                            type="button"
                            onClick={
                                handleBack
                            }
                        >

                            ← Back to Farmers

                        </button>

                    </div>

                </main>

            </>

        );

    }


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="admin-farmer-details-page">


                {/* ==================================
                    BACK
                ================================== */}

                <button

                    type="button"

                    className="details-back-btn"

                    onClick={
                        handleBack
                    }

                >

                    ← Back to Farmers

                </button>



                {/* ==================================
                    FARMER HEADER
                ================================== */}

                <section className="farmer-details-header">


                    <div className="farmer-details-profile">


                        {/* AVATAR */}

                        <div className="farmer-details-avatar">

                            {

                                farmer.full_name
                                    ?.charAt(0)
                                    ?.toUpperCase() ||

                                "F"

                            }

                        </div>


                        {/* NAME */}

                        <div>

                            <p className="details-page-label">

                                FARMER PROFILE

                            </p>


                            <h1>

                                {

                                    farmer.full_name ||

                                    "Farmer"

                                }

                            </h1>


                            <p className="farmer-id-text">

                                Farmer ID: #

                                {

                                    farmer.user_id

                                }

                            </p>

                        </div>

                    </div>


                    {/* CROP COUNT */}

                    <div className="farmer-details-count">

                        <span className="details-count-icon">

                            🌾

                        </span>


                        <div>

                            <strong>

                                {

                                    crops.length

                                }

                            </strong>


                            <span>

                                Crop Listings

                            </span>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    FARMER INFORMATION
                ================================== */}

                <section className="farmer-information-section">


                    <div className="details-section-heading">

                        <div>

                            <p>

                                FARMER INFORMATION

                            </p>


                            <h2>

                                Account Details

                            </h2>

                        </div>

                    </div>


                    <div className="farmer-information-grid">


                        {/* EMAIL */}

                        <div className="farmer-info-card">

                            <div className="farmer-info-icon">

                                📧

                            </div>


                            <div>

                                <small>

                                    Email Address

                                </small>


                                <strong>

                                    {

                                        farmer.email ||

                                        "-"

                                    }

                                </strong>

                            </div>

                        </div>



                        {/* PHONE */}

                        <div className="farmer-info-card">

                            <div className="farmer-info-icon">

                                📱

                            </div>


                            <div>

                                <small>

                                    Phone Number

                                </small>


                                <strong>

                                    {

                                        farmer.phone?.trim() ||

                                        "-"

                                    }

                                </strong>

                            </div>

                        </div>



                        {/* VILLAGE */}

                        <div className="farmer-info-card">

                            <div className="farmer-info-icon">

                                📍

                            </div>


                            <div>

                                <small>

                                    Village

                                </small>


                                <strong>

                                    {

                                        farmer.village ||

                                        "-"

                                    }

                                </strong>

                            </div>

                        </div>



                        {/* REGISTERED */}

                        <div className="farmer-info-card">

                            <div className="farmer-info-icon">

                                📅

                            </div>


                            <div>

                                <small>

                                    Registered On

                                </small>


                                <strong>

                                    {

                                        formatDate(
                                            farmer.created_at
                                        )

                                    }

                                </strong>

                            </div>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    CROP LISTINGS
                ================================== */}

                <section className="farmer-crops-section">


                    {/* HEADER */}

                    <div className="farmer-crops-header">

                        <div>

                            <p className="details-page-label">

                                FARM PRODUCTION

                            </p>


                            <h2>

                                Crop Listings

                            </h2>


                            <p>

                                Crops currently listed
                                by this farmer on SmartFarm.

                            </p>

                        </div>


                        <div className="crop-total-badge">

                            {crops.length}

                            {" "}

                            {

                                crops.length === 1
                                    ? "Crop"
                                    : "Crops"

                            }

                        </div>

                    </div>



                    {/* NO CROPS */}

                    {crops.length === 0 ? (

                        <div className="farmer-no-crops">

                            <div>

                                🌱

                            </div>


                            <h3>

                                No Crop Listings

                            </h3>


                            <p>

                                This farmer has not
                                added any crops yet.

                            </p>

                        </div>

                    ) : (

                        /* ==================================
                           CROP TABLE
                        ================================== */

                        <div className="farmer-crops-table-wrapper">

                            <table className="farmer-crops-table">

                                <thead>

                                    <tr>

                                        <th>
                                            Crop
                                        </th>

                                        <th>
                                            Category
                                        </th>

                                        <th>
                                            Quantity
                                        </th>

                                        <th>
                                            Price
                                        </th>

                                        <th>
                                            Status
                                        </th>

                                        <th>
                                            Added On
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {crops.map(
                                        (crop) => (

                                            <tr
                                                key={
                                                    crop.crop_id
                                                }
                                            >

                                                {/* CROP */}

                                                <td>

                                                    <div className="admin-crop-name">

                                                        <div className="admin-crop-icon">

                                                            🌾

                                                        </div>


                                                        <div>

                                                            <strong>

                                                                {
                                                                    crop.crop_name
                                                                }

                                                            </strong>


                                                            <small>

                                                                Crop ID: #

                                                                {
                                                                    crop.crop_id
                                                                }

                                                            </small>

                                                        </div>

                                                    </div>

                                                </td>


                                                {/* CATEGORY */}

                                                <td>

                                                    <span className="crop-category">

                                                        {
                                                            crop.category ||
                                                            "-"
                                                        }

                                                    </span>

                                                </td>


                                                {/* QUANTITY */}

                                                <td>

                                                    <strong className="crop-quantity">

                                                        {

                                                            formatQuantity(
                                                                crop.quantity
                                                            )

                                                        }

                                                        {" "}

                                                        {

                                                            crop.unit ||
                                                            "Kg"

                                                        }

                                                    </strong>

                                                </td>


                                                {/* PRICE */}

                                                <td>

                                                    <strong className="crop-price">

                                                        ₹

                                                        {

                                                            formatPrice(
                                                                crop.price
                                                            )

                                                        }

                                                        <small>

                                                            /

                                                            {

                                                                crop.unit ||
                                                                "Kg"

                                                            }

                                                        </small>

                                                    </strong>

                                                </td>


                                                {/* STATUS */}

                                                <td>

                                                    <span

                                                        className={

                                                            `crop-status ${getStatusClass(
                                                                crop.status
                                                            )}`

                                                        }

                                                    >

                                                        {

                                                            getStatusText(
                                                                crop.status
                                                            )

                                                        }

                                                    </span>

                                                </td>


                                                {/* DATE */}

                                                <td>

                                                    <span className="crop-date">

                                                        {

                                                            formatDate(
                                                                crop.created_at
                                                            )

                                                        }

                                                    </span>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>



                {/* ==================================
                    SUMMARY
                ================================== */}

                <section className="farmer-summary-section">


                    <div className="farmer-summary-card">

                        <div className="summary-icon">

                            🌱

                        </div>


                        <div>

                            <small>

                                Total Crop Listings

                            </small>


                            <strong>

                                {

                                    crops.length

                                }

                            </strong>


                            <p>

                                Total crops currently
                                associated with this farmer.

                            </p>

                        </div>

                    </div>



                    <div className="farmer-summary-card">

                        <div className="summary-icon">

                            🟢

                        </div>


                        <div>

                            <small>

                                Active Listings

                            </small>


                            <strong>

                                {

                                    crops.filter(
                                        (crop) =>
                                            crop.status ===
                                            "active"
                                    ).length

                                }

                            </strong>


                            <p>

                                Crops currently available
                                on the marketplace.

                            </p>

                        </div>

                    </div>


                </section>

            </main>

        </>

    );

}


export default AdminFarmerDetails;