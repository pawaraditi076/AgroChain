import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";

import "../styles/adminCropListings.css";


function AdminCropListings() {

    const navigate = useNavigate();

    const [crops, setCrops] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");


    // ==========================================
    // AUTH CONFIG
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
    // FETCH ALL CROPS
    // ==========================================

    const fetchCrops = async () => {

        try {

            setLoading(true);

            setError("");


            console.log(
                "Fetching all crop listings..."
            );


            const response =
                await API.get(
                    "/admin/crops",
                    getAuthConfig()
                );


            console.log(
                "Crop API Response:",
                response.data
            );


            if (response.data.success) {

                setCrops(
                    response.data.data || []
                );

            }

            else {

                setError(
                    response.data.message ||
                    "Failed to load crop listings."
                );

            }

        }

        catch (err) {

            console.error(
                "Crop Listings Error:",
                err
            );


            console.error(
                "Server Response:",
                err.response?.data
            );


            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load crop listings."
            );

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD
    // ==========================================

    useEffect(() => {

        fetchCrops();

    }, []);


    // ==========================================
    // SEARCH
    // ==========================================

    const filteredCrops =
        crops.filter((crop) => {

            const text =
                search.toLowerCase();


            return (

                crop.crop_name
                    ?.toLowerCase()
                    .includes(text)

                ||

                crop.category
                    ?.toLowerCase()
                    .includes(text)

                ||

                crop.farmer_name
                    ?.toLowerCase()
                    .includes(text)

                ||

                crop.village
                    ?.toLowerCase()
                    .includes(text)

            );

        });


    // ==========================================
    // DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) {

            return "-";

        }

        return new Date(date)
            .toLocaleDateString("en-IN");

    };


    // ==========================================
    // UI
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="admin-crops-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <div className="admin-crops-header">

                    <div>

                        <p className="admin-crops-label">
                            🌾 ADMIN PANEL
                        </p>


                        <h1>
                            All Crop Listings
                        </h1>


                        <p className="admin-crops-subtitle">
                            View all crops listed by
                            registered farmers.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="admin-crops-back-btn"
                        onClick={() =>
                            navigate("/admin")
                        }
                    >
                        ← Back to Dashboard
                    </button>

                </div>


                {/* ==================================
                    SUMMARY
                ================================== */}

                <div className="admin-crops-summary">

                    <div className="admin-crops-summary-card">

                        <span>
                            🌾
                        </span>

                        <div>

                            <h2>
                                {crops.length}
                            </h2>

                            <p>
                                Total Crop Listings
                            </p>

                        </div>

                    </div>


                    <div className="admin-crops-summary-card">

                        <span>
                            👨‍🌾
                        </span>

                        <div>

                            <h2>

                                {
                                    new Set(
                                        crops.map(
                                            crop =>
                                                crop.farmer_id
                                        )
                                    ).size
                                }

                            </h2>

                            <p>
                                Farmers with Listings
                            </p>

                        </div>

                    </div>

                </div>


                {/* ==================================
                    SEARCH
                ================================== */}

                <section className="admin-crops-filter">

                    <div className="admin-crops-search">

                        🔍

                        <input
                            type="text"
                            placeholder="Search crop, category or farmer..."
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                        />

                    </div>

                </section>


                {/* ==================================
                    RESULT
                ================================== */}

                <div className="admin-crops-result">

                    Showing{" "}

                    <strong>
                        {filteredCrops.length}
                    </strong>

                    {" "}of{" "}

                    <strong>
                        {crops.length}
                    </strong>

                    {" "}crop listings

                </div>


                {/* ==================================
                    LOADING
                ================================== */}

                {loading && (

                    <div className="admin-crops-message">

                        <h3>
                            Loading crop listings...
                        </h3>

                    </div>

                )}


                {/* ==================================
                    ERROR
                ================================== */}

                {!loading && error && (

                    <div className="admin-crops-error">

                        <h3>
                            ⚠️ Unable to load crops
                        </h3>

                        <p>
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={fetchCrops}
                        >
                            Retry
                        </button>

                    </div>

                )}


                {/* ==================================
                    TABLE
                ================================== */}

                {!loading &&
                    !error && (

                        <section className="admin-crops-table-section">

                            <div className="admin-crops-table-wrapper">

                                <table className="admin-crops-table">

                                    <thead>

                                        <tr>

                                            <th>
                                                ID
                                            </th>

                                            <th>
                                                Crop
                                            </th>

                                            <th>
                                                Farmer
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
                                                Listed On
                                            </th>

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {filteredCrops.length === 0 ? (

                                            <tr>

                                                <td
                                                    colSpan="8"
                                                    className="admin-crops-empty"
                                                >

                                                    No crop listings found.

                                                </td>

                                            </tr>

                                        ) : (

                                            filteredCrops.map(
                                                (crop) => (

                                                    <tr
                                                        key={
                                                            crop.crop_id
                                                        }
                                                    >

                                                        <td>

                                                            #
                                                            {
                                                                crop.crop_id
                                                            }

                                                        </td>


                                                        <td>

                                                            <strong>

                                                                {
                                                                    crop.crop_name ||
                                                                    "-"
                                                                }

                                                            </strong>

                                                        </td>


                                                        <td>

                                                            {
                                                                crop.farmer_name ||
                                                                "Unknown Farmer"
                                                            }

                                                        </td>


                                                        <td>

                                                            {
                                                                crop.category ||
                                                                "-"
                                                            }

                                                        </td>


                                                        <td>

                                                            {
                                                                crop.quantity ??
                                                                "-"
                                                            }

                                                            {" "}

                                                            {
                                                                crop.unit ||
                                                                ""
                                                            }

                                                        </td>


                                                        <td>

                                                            ₹
                                                            {
                                                                Number(
                                                                    crop.price || 0
                                                                ).toLocaleString(
                                                                    "en-IN"
                                                                )
                                                            }

                                                        </td>


                                                        <td>

                                                            {
                                                                crop.status ||
                                                                "Active"
                                                            }

                                                        </td>


                                                        <td>

                                                            {
                                                                formatDate(
                                                                    crop.created_at
                                                                )
                                                            }

                                                        </td>

                                                    </tr>

                                                )
                                            )

                                        )}

                                    </tbody>

                                </table>

                            </div>

                        </section>

                    )}

            </main>

        </>

    );

}


export default AdminCropListings;
