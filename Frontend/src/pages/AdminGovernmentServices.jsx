import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";

import { useToast } from "../components/ToastProvider";

import "../styles/adminGovernment.css";

const API_URL = "http://localhost:5000/api/admin/government";


function AdminGovernmentServices() {

    const navigate = useNavigate();

    const {
        success,
        error: errorToast
    } = useToast();


    const [schemes, setSchemes] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [stateFilter, setStateFilter] = useState("All");

    const [categoryFilter, setCategoryFilter] = useState("All");

    const [selectedScheme, setSelectedScheme] = useState(null);

    const [showDeleteConfirm, setShowDeleteConfirm] =
        useState(false);

    const [schemeToDelete, setSchemeToDelete] =
        useState(null);

    const [syncingScraper, setSyncingScraper] =
        useState(false);


    // ==========================================
    // GET TOKEN
    // ==========================================

    const token =
        localStorage.getItem("token");


    // ==========================================
    // FETCH GOVERNMENT SCHEMES
    // ==========================================

    const fetchSchemes = async () => {

        try {

            setLoading(true);

            setError("");


            if (!token) {

                const message =
                    "Authentication token not found.";

                setError(message);

                errorToast(message);

                return;

            }


            const response = await fetch(
                API_URL,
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
                    "Failed to fetch government schemes"
                );

            }


            setSchemes(
                result.data || []
            );

        }
        catch (err) {

            console.error(
                "Government Schemes Error:",
                err
            );


            const message =
                err.message ||
                "Unable to load government schemes";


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

        fetchSchemes();

    }, []);

    // ==========================================
    // SYNC SCHEMES VIA SELENIUM AI SCRAPER
    // ==========================================
    const handleSyncSeleniumScraper = async () => {
        try {
            setSyncingScraper(true);
            const response = await fetch("http://localhost:5000/api/admin/government/scrape", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                }
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "Failed to sync schemes via Selenium scraper");
            }
            success(result.message || "Government schemes synchronized via Selenium AI scraper!");
            await fetchSchemes();
        } catch (err) {
            console.error("Scraper sync error:", err);
            errorToast(err.message || "Error running Selenium scraper");
        } finally {
            setSyncingScraper(false);
        }
    };


    // ==========================================
    // UNIQUE STATES
    // ==========================================

    const states = [

        "All",

        ...new Set(
            schemes.map(
                scheme =>
                    scheme.state_name
            )
        )

    ];


    // ==========================================
    // UNIQUE CATEGORIES
    // ==========================================

    const categories = [

        "All",

        ...new Set(
            schemes.map(
                scheme =>
                    scheme.category
            )
        )

    ];


    // ==========================================
    // SEARCH + FILTER
    // ==========================================

    const filteredSchemes =
        schemes.filter(
            scheme => {

                const searchText =
                    search.toLowerCase();


                const matchesSearch =

                    scheme.scheme_name
                        ?.toLowerCase()
                        .includes(searchText)

                    ||

                    scheme.state_name
                        ?.toLowerCase()
                        .includes(searchText)

                    ||

                    scheme.category
                        ?.toLowerCase()
                        .includes(searchText);


                const matchesState =

                    stateFilter === "All" ||

                    scheme.state_name ===
                    stateFilter;


                const matchesCategory =

                    categoryFilter === "All" ||

                    scheme.category ===
                    categoryFilter;


                return (

                    matchesSearch &&

                    matchesState &&

                    matchesCategory

                );

            }
        );


    // ==========================================
    // VIEW DETAILS
    // ==========================================

    const handleViewDetails = (
        scheme
    ) => {

        setSelectedScheme(
            scheme
        );

    };


    // ==========================================
    // CLOSE DETAILS
    // ==========================================

    const closeDetails = () => {

        setSelectedScheme(null);

    };


    // ==========================================
    // OPEN DELETE CONFIRMATION
    // ==========================================

    const handleDelete = (
        schemeId
    ) => {

        setSchemeToDelete(
            schemeId
        );

        setShowDeleteConfirm(true);

    };


    // ==========================================
    // CANCEL DELETE
    // ==========================================

    const cancelDelete = () => {

        setSchemeToDelete(null);

        setShowDeleteConfirm(false);

    };


    // ==========================================
    // CONFIRM DELETE
    // ==========================================

    const confirmDeleteScheme = async () => {

        if (!schemeToDelete) {

            return;

        }


        try {

            const response =
                await fetch(
                    `${API_URL}/${schemeToDelete}`,
                    {
                        method: "DELETE",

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
                    "Failed to delete scheme"
                );

            }


            success(
                "Government scheme deleted successfully!"
            );


            setSelectedScheme(null);

            setSchemeToDelete(null);

            setShowDeleteConfirm(false);


            fetchSchemes();

        }
        catch (err) {

            console.error(
                "Delete Scheme Error:",
                err
            );


            errorToast(
                err.message ||
                "Failed to delete scheme"
            );

        }

    };


    // ==========================================
    // EDIT SCHEME
    // ==========================================

    const handleEdit = (
        scheme
    ) => {

        navigate(
            `/admin/government/edit/${scheme.scheme_id}`
        );

    };


    return (

        <>

            <Navbar />


            <main className="government-page">


                {/* ==================================
                    HEADER
                ================================== */}

                <div className="government-header">

                    <div>

                        <p className="government-label">
                            🏛️ ADMIN PANEL
                        </p>

                        <h1>
                            Government Services
                        </h1>

                        <p className="government-subtitle">
                            Manage government schemes and
                            agricultural services for farmers.
                        </p>

                    </div>


                    <button
                        className="government-back-btn"
                        onClick={() =>
                            navigate("/admin")
                        }
                    >
                        ← Back to Dashboard
                    </button>

                </div>



                {/* ==================================
                    TOP SUMMARY
                ================================== */}

                <div className="government-summary">

                    <div className="government-summary-card">

                        <span>
                            🏛️
                        </span>

                        <div>

                            <h2>
                                {schemes.length}
                            </h2>

                            <p>
                                Total Schemes
                            </p>

                        </div>

                    </div>



                    <div className="government-summary-card">

                        <span>
                            🇮🇳
                        </span>

                        <div>

                            <h2>
                                {
                                    states.length - 1
                                }
                            </h2>

                            <p>
                                States / Regions
                            </p>

                        </div>

                    </div>



                    <div className="government-summary-card">

                        <span>
                            📂
                        </span>

                        <div>

                            <h2>
                                {
                                    categories.length - 1
                                }
                            </h2>

                            <p>
                                Categories
                            </p>

                        </div>

                    </div>

                </div>



                {/* ==================================
                    FILTER AREA
                ================================== */}

                <section className="government-filter-section">

                    <div className="government-search">

                        <span>
                            🔍
                        </span>

                        <input
                            type="text"
                            placeholder="Search scheme, state or category..."
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                        />

                    </div>



                    <select
                        value={stateFilter}
                        onChange={(e) =>
                            setStateFilter(
                                e.target.value
                            )
                        }
                    >

                        {states.map(
                            state => (

                                <option
                                    key={state}
                                    value={state}
                                >
                                    {state}
                                </option>

                            )
                        )}

                    </select>



                    <select
                        value={categoryFilter}
                        onChange={(e) =>
                            setCategoryFilter(
                                e.target.value
                            )
                        }
                    >

                        {categories.map(
                            category => (

                                <option
                                    key={category}
                                    value={category}
                                >
                                    {category}
                                </option>

                            )
                        )}

                    </select>



                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="scrape-selenium-btn"
                            onClick={handleSyncSeleniumScraper}
                            disabled={syncingScraper}
                            style={{
                                backgroundColor: syncingScraper ? "#9ca3af" : "#2563eb",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "8px",
                                padding: "10px 18px",
                                fontWeight: "600",
                                fontSize: "14px",
                                cursor: syncingScraper ? "not-allowed" : "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                boxShadow: "0 2px 6px rgba(37, 99, 235, 0.3)",
                                transition: "all 0.2s ease"
                            }}
                        >
                            {syncingScraper ? "⏳ Scraping via Selenium AI..." : "⚡ Sync Schemes (Selenium AI)"}
                        </button>

                        <button
                            className="add-government-btn"
                            onClick={() =>
                                navigate(
                                    "/admin/government/add"
                                )
                            }
                        >
                            + Add Scheme
                        </button>
                    </div>

                </section>



                {/* ==================================
                    RESULT COUNT
                ================================== */}

                <div className="government-result-info">

                    Showing{" "}

                    <strong>
                        {filteredSchemes.length}
                    </strong>

                    {" "}of{" "}

                    <strong>
                        {schemes.length}
                    </strong>

                    {" "}schemes

                </div>



                {/* ==================================
                    LOADING
                ================================== */}

                {loading && (

                    <div className="government-message">

                        <div className="loader"></div>

                        <p>
                            Loading government schemes...
                        </p>

                    </div>

                )}



                {/* ==================================
                    ERROR
                ================================== */}

                {!loading && error && (

                    <div className="government-error">

                        <span>
                            ⚠️
                        </span>

                        <p>
                            {error}
                        </p>

                        <button
                            onClick={fetchSchemes}
                        >
                            Retry
                        </button>

                    </div>

                )}



                {/* ==================================
                    SCHEME TABLE
                ================================== */}

                {!loading &&
                    !error && (

                        <section className="government-table-section">

                            <div className="government-table-wrapper">

                                <table className="government-table">

                                    <thead>

                                        <tr>

                                            <th>
                                                ID
                                            </th>

                                            <th>
                                                Scheme Name
                                            </th>

                                            <th>
                                                State
                                            </th>

                                            <th>
                                                Category
                                            </th>

                                            <th>
                                                Application
                                            </th>

                                            <th>
                                                Status
                                            </th>

                                            <th>
                                                Last Updated
                                            </th>

                                            <th>
                                                Action
                                            </th>

                                        </tr>

                                    </thead>



                                    <tbody>

                                        {filteredSchemes.length === 0 ? (

                                            <tr>

                                                <td
                                                    colSpan="8"
                                                    className="no-schemes"
                                                >

                                                    No government schemes found.

                                                </td>

                                            </tr>

                                        ) : (

                                            filteredSchemes.map(
                                                scheme => (

                                                    <tr
                                                        key={
                                                            scheme.scheme_id
                                                        }
                                                    >

                                                        <td>

                                                            <span className="scheme-id">

                                                                #
                                                                {
                                                                    scheme.scheme_id
                                                                }

                                                            </span>

                                                        </td>



                                                        <td>

                                                            <div className="scheme-name-cell">

                                                                <strong>
                                                                    {
                                                                        scheme.scheme_name
                                                                    }
                                                                </strong>

                                                                <small>

                                                                    {
                                                                        scheme.description
                                                                        ?.substring(
                                                                            0,
                                                                            80
                                                                        )
                                                                    }

                                                                    {
                                                                        scheme.description?.length > 80
                                                                            ? "..."
                                                                            : ""
                                                                    }

                                                                </small>

                                                            </div>

                                                        </td>



                                                        <td>

                                                            {
                                                                scheme.state_name
                                                            }

                                                        </td>



                                                        <td>

                                                            <span className="category-badge">

                                                                {
                                                                    scheme.category
                                                                }

                                                            </span>

                                                        </td>



                                                        <td>

                                                            {
                                                                scheme.application_mode
                                                            }

                                                        </td>



                                                        <td>

                                                            <span
                                                                className={
                                                                    scheme.status
                                                                        ?.toLowerCase() === "active"
                                                                        ? "status-active"
                                                                        : "status-inactive"
                                                                }
                                                            >

                                                                {
                                                                    scheme.status
                                                                }

                                                            </span>

                                                        </td>



                                                        <td>

                                                            {
                                                                scheme.last_updated
                                                                    ? new Date(
                                                                        scheme.last_updated
                                                                    ).toLocaleDateString(
                                                                        "en-IN"
                                                                    )
                                                                    : "-"
                                                            }

                                                        </td>



                                                        <td>

                                                            <div className="scheme-actions">

                                                                <button
                                                                    className="view-scheme-btn"
                                                                    onClick={() =>
                                                                        handleViewDetails(
                                                                            scheme
                                                                        )
                                                                    }
                                                                >
                                                                    View
                                                                </button>



                                                                <button
                                                                    className="edit-scheme-btn"
                                                                    onClick={() =>
                                                                        handleEdit(
                                                                            scheme
                                                                        )
                                                                    }
                                                                >
                                                                    Edit
                                                                </button>



                                                                <button
                                                                    className="delete-scheme-btn"
                                                                    onClick={() =>
                                                                        handleDelete(
                                                                            scheme.scheme_id
                                                                        )
                                                                    }
                                                                >
                                                                    Delete
                                                                </button>

                                                            </div>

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



                {/* ==================================
                    DETAILS MODAL
                ================================== */}

                {selectedScheme && (

                    <div
                        className="scheme-modal-overlay"
                        onClick={closeDetails}
                    >

                        <div
                            className="scheme-modal"
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="scheme-modal-header">

                                <div>

                                    <span>
                                        🏛️ Government Scheme
                                    </span>

                                    <h2>
                                        {
                                            selectedScheme.scheme_name
                                        }
                                    </h2>

                                </div>



                                <button
                                    className="modal-close-btn"
                                    onClick={
                                        closeDetails
                                    }
                                >
                                    ×
                                </button>

                            </div>



                            <div className="scheme-modal-body">


                                <div className="scheme-detail-grid">

                                    <div>

                                        <label>
                                            State
                                        </label>

                                        <p>
                                            {
                                                selectedScheme.state_name
                                            }
                                        </p>

                                    </div>



                                    <div>

                                        <label>
                                            Category
                                        </label>

                                        <p>
                                            {
                                                selectedScheme.category
                                            }
                                        </p>

                                    </div>



                                    <div>

                                        <label>
                                            Application Mode
                                        </label>

                                        <p>
                                            {
                                                selectedScheme.application_mode
                                            }
                                        </p>

                                    </div>



                                    <div>

                                        <label>
                                            Status
                                        </label>

                                        <p>
                                            {
                                                selectedScheme.status
                                            }
                                        </p>

                                    </div>

                                </div>



                                <div className="scheme-detail-block">

                                    <label>
                                        Description
                                    </label>

                                    <p>
                                        {
                                            selectedScheme.description ||
                                            "No description available."
                                        }
                                    </p>

                                </div>



                                <div className="scheme-detail-block">

                                    <label>
                                        Benefits
                                    </label>

                                    <p>
                                        {
                                            selectedScheme.benefits ||
                                            "Not specified."
                                        }
                                    </p>

                                </div>



                                <div className="scheme-detail-block">

                                    <label>
                                        Eligibility
                                    </label>

                                    <p>
                                        {
                                            selectedScheme.eligibility ||
                                            "Not specified."
                                        }
                                    </p>

                                </div>



                                <div className="scheme-detail-block">

                                    <label>
                                        Required Documents
                                    </label>

                                    <p>
                                        {
                                            selectedScheme.required_documents ||
                                            "Not specified."
                                        }
                                    </p>

                                </div>



                                {selectedScheme.official_link && (

                                    <div className="scheme-official-link">

                                        <a
                                            href={
                                                selectedScheme.official_link
                                            }
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            🔗 Open Official Website
                                        </a>

                                    </div>

                                )}

                            </div>



                            <div className="scheme-modal-footer">

                                <button
                                    className="modal-edit-btn"
                                    onClick={() =>
                                        handleEdit(
                                            selectedScheme
                                        )
                                    }
                                >
                                    ✏️ Edit Scheme
                                </button>



                                <button
                                    className="modal-delete-btn"
                                    onClick={() =>
                                        handleDelete(
                                            selectedScheme.scheme_id
                                        )
                                    }
                                >
                                    🗑️ Delete
                                </button>

                            </div>

                        </div>

                    </div>

                )}



                {/* ==================================
                    DELETE CONFIRMATION
                ================================== */}

                {showDeleteConfirm && (

                    <div
                        className="scheme-modal-overlay"
                        onClick={cancelDelete}
                    >

                        <div
                            className="scheme-modal"
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="scheme-modal-header">

                                <div>

                                    <span>
                                        ⚠️ Confirmation
                                    </span>

                                    <h2>
                                        Delete Government Scheme?
                                    </h2>

                                </div>


                                <button
                                    className="modal-close-btn"
                                    onClick={cancelDelete}
                                >
                                    ×
                                </button>

                            </div>


                            <div className="scheme-modal-body">

                                <p>
                                    Are you sure you want to
                                    delete this government scheme?
                                </p>

                                <p>
                                    This action cannot be undone.
                                </p>

                            </div>


                            <div className="scheme-modal-footer">

                                <button
                                    className="modal-edit-btn"
                                    onClick={cancelDelete}
                                >
                                    Cancel
                                </button>


                                <button
                                    className="modal-delete-btn"
                                    onClick={confirmDeleteScheme}
                                >
                                    🗑️ Delete
                                </button>

                            </div>

                        </div>

                    </div>

                )}

            </main>

        </>

    );

}


export default AdminGovernmentServices;