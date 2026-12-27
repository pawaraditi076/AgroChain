import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

import "../styles/adminAddGovernment.css";

const API_URL = "http://localhost:5000/api/admin/government";

function AdminAddGovernmentScheme() {

    const navigate = useNavigate();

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

    const [loading, setLoading] = useState(false);

    const [message, setMessage] = useState({
        type: "",
        text: ""
    });


    // ==============================
    // HANDLE INPUT
    // ==============================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

    };


    // ==============================
    // SUBMIT FORM
    // ==============================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage({
            type: "",
            text: ""
        });


        // Required field validation

        if (
            !formData.scheme_name.trim() ||
            !formData.state_name.trim() ||
            !formData.category.trim() ||
            !formData.application_mode.trim()
        ) {

            setMessage({
                type: "error",
                text: "Please fill all required fields."
            });

            return;
        }


        try {

            setLoading(true);

            const token =
                localStorage.getItem("token");


            const response = await fetch(
                API_URL,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",

                        Authorization:
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        ...formData,

                        // Send null instead of empty date
                        last_updated:
                            formData.last_updated ||
                            null
                    })
                }
            );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Failed to add government scheme."
                );

            }


            // SUCCESS

            setMessage({
                type: "success",
                text:
                    "Government scheme added successfully!"
            });


            // Reset form

            setFormData({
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


            // Go back after short delay

            setTimeout(() => {

                navigate("/admin/government");

            }, 1200);

        }
        catch (error) {

            console.error(
                "Add Government Scheme Error:",
                error
            );

            setMessage({
                type: "error",
                text:
                    error.message ||
                    "Something went wrong."
            });

        }
        finally {

            setLoading(false);

        }

    };


    // ==============================
    // CANCEL
    // ==============================

    const handleCancel = () => {

        navigate("/admin/government");

    };


    return (

        <>
            <Navbar />

            <main className="admin-add-government-page">

                {/* HEADER */}

                <div className="admin-add-government-header">

                    <div>

                        <p className="admin-government-label">
                            🏛️ ADMIN PANEL
                        </p>

                        <h1>
                            Add Government Scheme
                        </h1>

                        <p>
                            Add a new government scheme
                            for farmers.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="government-back-btn"
                        onClick={handleCancel}
                    >
                        ← Back
                    </button>

                </div>


                {/* NOTIFICATION */}

                {message.text && (

                    <div
                        className={`scheme-notification ${
                            message.type
                        }`}
                    >

                        {message.type === "success"
                            ? "✓"
                            : "✕"
                        }

                        <span>
                            {message.text}
                        </span>

                    </div>

                )}


                {/* FORM */}

                <form
                    className="admin-government-form"
                    onSubmit={handleSubmit}
                >

                    {/* BASIC INFORMATION */}

                    <section className="scheme-form-section">

                        <h2>
                            Basic Information
                        </h2>

                        <div className="scheme-form-grid">

                            {/* Scheme Name */}

                            <div className="form-group full-width">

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

                            <div className="form-group">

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

                            <div className="form-group">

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

                            <div className="form-group">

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

                            <div className="form-group">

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


                    {/* DESCRIPTION */}

                    <section className="scheme-form-section">

                        <h2>
                            Scheme Details
                        </h2>

                        <div className="form-group">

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
                                placeholder="Enter detailed description of the scheme"
                                rows="5"
                            />

                        </div>


                        <div className="form-group">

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


                        <div className="form-group">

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


                        <div className="form-group">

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


                    {/* APPLICATION INFORMATION */}

                    <section className="scheme-form-section">

                        <h2>
                            Application Information
                        </h2>

                        <div className="scheme-form-grid">

                            <div className="form-group">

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


                            <div className="form-group">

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


                    {/* BUTTONS */}

                    <div className="scheme-form-actions">

                        <button
                            type="button"
                            className="scheme-cancel-btn"
                            onClick={handleCancel}
                            disabled={loading}
                        >
                            Cancel
                        </button>


                        <button
                            type="submit"
                            className="scheme-submit-btn"
                            disabled={loading}
                        >

                            {loading
                                ? "Adding..."
                                : "✓ Add Government Scheme"
                            }

                        </button>

                    </div>

                </form>

            </main>
        </>

    );

}

export default AdminAddGovernmentScheme;