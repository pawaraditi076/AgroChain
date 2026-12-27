import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import "../styles/adminEditGovernment.css";

const API_URL =
    "http://localhost:5000/api/admin/government";

function AdminEditGovernmentScheme() {

    const navigate = useNavigate();
    const { id } = useParams();

    const [formData, setFormData] = useState({
        scheme_name: "",
        state_name: "",
        category: "",
        application_mode: "",
        description: "",
        benefits: "",
        eligibility: "",
        required_documents: "",
        official_link: "",
        status: "Active",
        last_updated: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState({
        type: "",
        text: ""
    });


    // =====================================================
    // GET SCHEME BY ID
    // =====================================================

    useEffect(() => {

        const fetchScheme = async () => {

            try {

                setLoading(true);

                const token =
                    localStorage.getItem("token");

                const response = await fetch(
                    `${API_URL}/${id}`,
                    {
                        method: "GET",

                        headers: {
                            "Content-Type": "application/json",
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


                /*
                 * Do not directly call response.json()
                 * because a 404/500 may return HTML.
                 */

                const contentType =
                    response.headers.get("content-type") || "";


                let result;

                if (
                    contentType.includes(
                        "application/json"
                    )
                ) {

                    result =
                        await response.json();

                } else {

                    const text =
                        await response.text();

                    throw new Error(
                        `Server returned ${response.status}: ${text.substring(0, 100)}`
                    );

                }


                if (!response.ok) {

                    throw new Error(
                        result.message ||
                        "Failed to load government scheme"
                    );

                }


                const scheme =
                    result.data;


                if (!scheme) {

                    throw new Error(
                        "Government scheme data not found"
                    );

                }


                // =================================================
                // SET FORM DATA
                // =================================================

                setFormData({

                    scheme_name:
                        scheme.scheme_name || "",

                    state_name:
                        scheme.state_name || "",

                    category:
                        scheme.category || "",

                    application_mode:
                        scheme.application_mode || "",

                    description:
                        scheme.description || "",

                    benefits:
                        scheme.benefits || "",

                    eligibility:
                        scheme.eligibility || "",

                    required_documents:
                        scheme.required_documents || "",

                    official_link:
                        scheme.official_link || "",

                    status:
                        scheme.status || "Active",

                    last_updated:
                        scheme.last_updated
                            ? String(
                                scheme.last_updated
                            ).substring(0, 10)
                            : ""

                });

            }
            catch (error) {

                console.error(
                    "Fetch Scheme Error:",
                    error
                );

                setMessage({
                    type: "error",
                    text:
                        error.message ||
                        "Unable to load government scheme."
                });

            }
            finally {

                setLoading(false);

            }

        };


        if (id) {
            fetchScheme();
        }

    }, [id]);


    // =====================================================
    // HANDLE INPUT
    // =====================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

    };


    // =====================================================
    // UPDATE SCHEME
    // =====================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage({
            type: "",
            text: ""
        });


        // =================================================
        // VALIDATION
        // =================================================

        if (
            !formData.scheme_name.trim() ||
            !formData.state_name.trim() ||
            !formData.category.trim() ||
            !formData.application_mode.trim()
        ) {

            setMessage({
                type: "error",
                text:
                    "Please fill all required fields."
            });

            return;
        }


        try {

            setSaving(true);

            const token =
                localStorage.getItem("token");


            const response = await fetch(
                `${API_URL}/${id}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json",

                        Authorization:
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({

                        scheme_name:
                            formData.scheme_name,

                        state_name:
                            formData.state_name,

                        category:
                            formData.category,

                        application_mode:
                            formData.application_mode,

                        description:
                            formData.description,

                        benefits:
                            formData.benefits,

                        eligibility:
                            formData.eligibility,

                        required_documents:
                            formData.required_documents,

                        official_link:
                            formData.official_link,

                        status:
                            formData.status,

                        last_updated:
                            formData.last_updated ||
                            null

                    })
                }
            );


            const contentType =
                response.headers.get(
                    "content-type"
                ) || "";


            let result;


            if (
                contentType.includes(
                    "application/json"
                )
            ) {

                result =
                    await response.json();

            } else {

                const text =
                    await response.text();

                throw new Error(
                    `Server returned ${response.status}: ${text.substring(0, 100)}`
                );

            }


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Failed to update government scheme"
                );

            }


            // =================================================
            // SUCCESS
            // =================================================

            setMessage({
                type: "success",
                text:
                    "Government scheme updated successfully!"
            });


            // Go back to Government Scheme page

            setTimeout(() => {

                navigate(
                    "/admin/government"
                );

            }, 1000);

        }
        catch (error) {

            console.error(
                "Update Scheme Error:",
                error
            );

            setMessage({
                type: "error",
                text:
                    error.message ||
                    "Something went wrong while updating."
            });

        }
        finally {

            setSaving(false);

        }

    };


    // =====================================================
    // BACK / CANCEL
    // =====================================================

    const handleBack = () => {

        navigate(
            "/admin/government"
        );

    };


    // =====================================================
    // LOADING SCREEN
    // =====================================================

    if (loading) {

        return (
            <>
                <Navbar />

                <main className="edit-government-page">

                    <div className="edit-government-loading">

                        <div className="edit-loader"></div>

                        <p>
                            Loading government scheme...
                        </p>

                    </div>

                </main>
            </>
        );

    }


    // =====================================================
    // PAGE
    // =====================================================

    return (
        <>
            <Navbar />

            <main className="edit-government-page">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="edit-government-header">

                    <div>

                        <div className="admin-label">
                            🏛️ ADMIN PANEL
                        </div>

                        <h1>
                            Edit Government Scheme
                        </h1>

                        <p>
                            Update the government scheme
                            information.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="edit-back-btn"
                        onClick={handleBack}
                    >
                        ← Back
                    </button>

                </div>


                {/* =================================================
                    NOTIFICATION
                ================================================= */}

                {message.text && (

                    <div
                        className={
                            `edit-notification ${message.type}`
                        }
                    >

                        <span className="notification-icon">

                            {message.type === "success"
                                ? "✓"
                                : "✕"
                            }

                        </span>

                        <span>
                            {message.text}
                        </span>

                    </div>

                )}


                {/* =================================================
                    FORM
                ================================================= */}

                <form
                    className="edit-government-form"
                    onSubmit={handleSubmit}
                >


                    {/* =================================================
                        BASIC INFORMATION
                    ================================================= */}

                    <section className="edit-form-section">

                        <h2>
                            Basic Information
                        </h2>


                        <div className="edit-form-grid">


                            {/* Scheme Name */}

                            <div className="edit-form-group full-width">

                                <label>
                                    Scheme Name
                                    <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    name="scheme_name"
                                    value={
                                        formData.scheme_name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="Enter scheme name"
                                />

                            </div>


                            {/* State */}

                            <div className="edit-form-group">

                                <label>
                                    State / Region
                                    <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    name="state_name"
                                    value={
                                        formData.state_name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g. Maharashtra"
                                />

                            </div>


                            {/* Category */}

                            <div className="edit-form-group">

                                <label>
                                    Category
                                    <span>*</span>
                                </label>

                                <select
                                    name="category"
                                    value={
                                        formData.category
                                    }
                                    onChange={
                                        handleChange
                                    }
                                >

                                    <option value="">
                                        Select Category
                                    </option>

                                    <option value="Agriculture">
                                        Agriculture
                                    </option>

                                    <option value="Crop Insurance">
                                        Crop Insurance
                                    </option>

                                    <option value="Finance">
                                        Finance
                                    </option>

                                    <option value="Subsidy">
                                        Subsidy
                                    </option>

                                    <option value="Irrigation">
                                        Irrigation
                                    </option>

                                    <option value="Equipment">
                                        Equipment
                                    </option>

                                    <option value="Other">
                                        Other
                                    </option>

                                </select>

                            </div>


                            {/* Application Mode */}

                            <div className="edit-form-group">

                                <label>
                                    Application Mode
                                    <span>*</span>
                                </label>

                                <select
                                    name="application_mode"
                                    value={
                                        formData.application_mode
                                    }
                                    onChange={
                                        handleChange
                                    }
                                >

                                    <option value="">
                                        Select Application Mode
                                    </option>

                                    <option value="Online">
                                        Online
                                    </option>

                                    <option value="Offline">
                                        Offline
                                    </option>

                                    <option value="Both">
                                        Both (Online & Offline)
                                    </option>

                                </select>

                            </div>


                            {/* Status */}

                            <div className="edit-form-group">

                                <label>
                                    Status
                                </label>

                                <select
                                    name="status"
                                    value={
                                        formData.status
                                    }
                                    onChange={
                                        handleChange
                                    }
                                >

                                    <option value="Active">
                                        Active
                                    </option>

                                    <option value="Inactive">
                                        Inactive
                                    </option>

                                </select>

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        SCHEME DETAILS
                    ================================================= */}

                    <section className="edit-form-section">

                        <h2>
                            Scheme Details
                        </h2>


                        {/* Description */}

                        <div className="edit-form-group">

                            <label>
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={
                                    formData.description
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Enter detailed description"
                                rows="5"
                            />

                        </div>


                        {/* Benefits */}

                        <div className="edit-form-group">

                            <label>
                                Benefits
                            </label>

                            <textarea
                                name="benefits"
                                value={
                                    formData.benefits
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Enter benefits provided by the scheme"
                                rows="4"
                            />

                        </div>


                        {/* Eligibility */}

                        <div className="edit-form-group">

                            <label>
                                Eligibility
                            </label>

                            <textarea
                                name="eligibility"
                                value={
                                    formData.eligibility
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Enter eligibility criteria"
                                rows="4"
                            />

                        </div>


                        {/* Required Documents */}

                        <div className="edit-form-group">

                            <label>
                                Required Documents
                            </label>

                            <textarea
                                name="required_documents"
                                value={
                                    formData.required_documents
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Example: Aadhaar Card, Land Documents, Bank Passbook"
                                rows="4"
                            />

                        </div>

                    </section>


                    {/* =================================================
                        APPLICATION INFORMATION
                    ================================================= */}

                    <section className="edit-form-section">

                        <h2>
                            Application Information
                        </h2>


                        <div className="edit-form-grid">


                            {/* Official Website */}

                            <div className="edit-form-group">

                                <label>
                                    Official Website
                                </label>

                                <input
                                    type="url"
                                    name="official_link"
                                    value={
                                        formData.official_link
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="https://example.gov.in"
                                />

                            </div>


                            {/* Last Updated */}

                            <div className="edit-form-group">

                                <label>
                                    Last Updated
                                </label>

                                <input
                                    type="date"
                                    name="last_updated"
                                    value={
                                        formData.last_updated
                                    }
                                    onChange={
                                        handleChange
                                    }
                                />

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        BUTTONS
                    ================================================= */}

                    <div className="edit-form-actions">

                        <button
                            type="button"
                            className="edit-cancel-btn"
                            onClick={handleBack}
                            disabled={saving}
                        >
                            Cancel
                        </button>


                        <button
                            type="submit"
                            className="edit-update-btn"
                            disabled={saving}
                        >

                            {saving
                                ? "Updating..."
                                : "✓ Update Government Scheme"
                            }

                        </button>

                    </div>

                </form>

            </main>
        </>
    );
}

export default AdminEditGovernmentScheme;