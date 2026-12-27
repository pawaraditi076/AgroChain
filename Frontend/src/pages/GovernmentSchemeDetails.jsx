import {
    useEffect,
    useState
} from "react";

import {
    useNavigate,
    useParams
} from "react-router-dom";

import Navbar
    from "../components/Navbar";

import API
    from "../services/api";

import { useToast }
    from "../components/ToastProvider";

import "../styles/governmentSchemeDetails.css";


function GovernmentSchemeDetails() {

    const {
        id
    } = useParams();

    const navigate =
        useNavigate();


    // ==========================================
    // TOAST
    // ==========================================

    const {
        success,
        error: errorToast
    } = useToast();


    // ==========================================
    // STATE
    // ==========================================

    const [
        scheme,
        setScheme
    ] = useState(null);


    const [
        loading,
        setLoading
    ] = useState(true);


    const [
        error,
        setError
    ] = useState("");


    // ==========================================
    // FETCH SCHEME DETAILS
    // ==========================================

    useEffect(() => {

        const fetchSchemeDetails =
            async () => {

                try {

                    setLoading(true);

                    setError("");


                    console.log(
                        "Fetching scheme:",
                        id
                    );


                    const response =
                        await API.get(
                            `/government/${id}`
                        );


                    console.log(
                        "Scheme Details:",
                        response.data
                    );


                    let schemeData = null;


                    /*
                     * Supports:
                     *
                     * {
                     *   success: true,
                     *   data: {...}
                     * }
                     *
                     * OR
                     *
                     * {...}
                     */


                    if (
                        response.data?.data
                    ) {

                        schemeData =
                            response.data.data;

                    }

                    else {

                        schemeData =
                            response.data;

                    }


                    if (!schemeData) {

                        const message =
                            "The requested government scheme could not be found.";

                        setError(message);
                        errorToast(message);

                        return;

                    }


                    setScheme(
                        schemeData
                    );

                }

                catch (err) {

                    console.error(
                        "Scheme Details Error:",
                        err
                    );


                    console.error(
                        "Backend Response:",
                        err.response?.data
                    );


                    const message =
                        err.response?.data?.message ||
                        "Unable to load scheme details.";

                    setError(message);
                    errorToast(message);

                }

                finally {

                    setLoading(false);

                }

            };


        fetchSchemeDetails();

    }, [id]);


    // ==========================================
    // APPLY NOW
    // ==========================================

    const handleApply = () => {

        if (
            scheme?.official_link
        ) {

            window.open(
                scheme.official_link,
                "_blank",
                "noopener,noreferrer"
            );

            success(
                "Official government website opened."
            );

        } else {

            errorToast(
                "Official website link is not available."
            );

        }

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <>

                <Navbar />


                <div className="government-details-page">

                    <div className="government-details-loading">

                        <div className="details-loading-icon">
                            🌾
                        </div>


                        <h2>
                            Loading Scheme Details...
                        </h2>


                        <p>
                            Please wait while we
                            fetch the scheme information.
                        </p>

                    </div>

                </div>

            </>

        );

    }


    // ==========================================
    // ERROR
    // ==========================================

    if (
        error ||
        !scheme
    ) {

        return (

            <>

                <Navbar />


                <div className="government-details-page">

                    <div className="government-details-error">

                        <div className="details-error-icon">
                            ⚠️
                        </div>


                        <h2>
                            Scheme Not Found
                        </h2>


                        <p>
                            {error ||
                                "The requested government scheme could not be found."}
                        </p>


                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/government"
                                )
                            }
                        >

                            ← Back to Government Schemes

                        </button>

                    </div>

                </div>

            </>

        );

    }


    const isAllIndia =
        scheme.state_name ===
        "All India";


    return (

        <>

            {/* ==================================
                NAVBAR
            ================================== */}

            <Navbar />


            <div className="government-details-page">


                {/* ==================================
                    BACK BUTTON
                ================================== */}

                <div className="government-details-container">

                    <button

                        type="button"

                        className="government-back-btn"

                        onClick={() =>
                            navigate(
                                "/government"
                            )
                        }

                    >

                        ← Back to Government Schemes

                    </button>



                    {/* ==================================
                        HERO
                    ================================== */}

                    <section className="government-details-hero">


                        <div className="details-hero-icon">

                            🏛️

                        </div>


                        <div className="details-hero-content">


                            <div className="details-top-row">


                                <span className="details-status">

                                    {scheme.status ||
                                        "Available"}

                                </span>


                                <span className="details-location">

                                    {isAllIndia
                                        ? "🇮🇳 All India"
                                        : `📍 ${scheme.state_name}`}

                                </span>

                            </div>


                            <h1>

                                {scheme.scheme_name}

                            </h1>


                            {scheme.category && (

                                <span className="details-category">

                                    {scheme.category}

                                </span>

                            )}

                        </div>

                    </section>



                    {/* ==================================
                        MAIN CONTENT
                    ================================== */}

                    <div className="government-details-layout">


                        {/* ==================================
                            LEFT CONTENT
                        ================================== */}

                        <main className="government-details-content">


                            {/* DESCRIPTION */}

                            <section className="details-section">

                                <span className="details-section-label">

                                    ABOUT THE SCHEME

                                </span>


                                <h2>
                                    Scheme Overview
                                </h2>


                                <p>

                                    {scheme.description ||
                                        "Information about this government scheme is currently unavailable."}

                                </p>

                            </section>



                            {/* BENEFITS */}

                            {scheme.benefits && (

                                <section className="details-section">

                                    <span className="details-section-label">

                                        BENEFITS

                                    </span>


                                    <h2>
                                        Key Benefits
                                    </h2>


                                    <div className="details-benefit-box">

                                        <span className="benefit-icon">
                                            🌾
                                        </span>


                                        <p>

                                            {scheme.benefits}

                                        </p>

                                    </div>

                                </section>

                            )}



                            {/* ELIGIBILITY */}

                            {scheme.eligibility && (

                                <section className="details-section">

                                    <span className="details-section-label">

                                        ELIGIBILITY

                                    </span>


                                    <h2>
                                        Who Can Apply?
                                    </h2>


                                    <p>

                                        {scheme.eligibility}

                                    </p>

                                </section>

                            )}



                            {/* DOCUMENTS */}

                            {scheme.required_documents && (

                                <section className="details-section">

                                    <span className="details-section-label">

                                        DOCUMENTS

                                    </span>


                                    <h2>
                                        Required Documents
                                    </h2>


                                    <div className="details-document-box">

                                        <p>

                                            {scheme.required_documents}

                                        </p>

                                    </div>

                                </section>

                            )}



                            {/* APPLICATION */}

                            <section className="details-section">

                                <span className="details-section-label">

                                    APPLICATION

                                </span>


                                <h2>
                                    How to Apply
                                </h2>


                                <div className="details-application-info">


                                    <div>

                                        <span>
                                            Application Mode
                                        </span>

                                        <strong>

                                            {scheme.application_mode ||
                                                "Not specified"}

                                        </strong>

                                    </div>


                                    <div>

                                        <span>
                                            Available For
                                        </span>

                                        <strong>

                                            {scheme.state_name ||
                                                "All India"}

                                        </strong>

                                    </div>


                                </div>


                                {scheme.official_link && (

                                    <button

                                        type="button"

                                        className="details-apply-btn"

                                        onClick={
                                            handleApply
                                        }

                                    >

                                        Apply / Visit Official Website ↗

                                    </button>

                                )}

                            </section>

                        </main>



                        {/* ==================================
                            RIGHT SIDEBAR
                        ================================== */}

                        <aside className="government-details-sidebar">


                            {/* QUICK INFO */}

                            <div className="details-sidebar-card">

                                <h3>
                                    Scheme Information
                                </h3>


                                <div className="details-info-row">

                                    <span>
                                        State
                                    </span>

                                    <strong>

                                        {scheme.state_name ||
                                            "All India"}

                                    </strong>

                                </div>


                                <div className="details-info-row">

                                    <span>
                                        Category
                                    </span>

                                    <strong>

                                        {scheme.category ||
                                            "Agriculture"}

                                    </strong>

                                </div>


                                <div className="details-info-row">

                                    <span>
                                        Application
                                    </span>

                                    <strong>

                                        {scheme.application_mode ||
                                            "Not specified"}

                                    </strong>

                                </div>


                                <div className="details-info-row">

                                    <span>
                                        Status
                                    </span>

                                    <strong className="active-info">

                                        {scheme.status ||
                                            "Active"}

                                    </strong>

                                </div>


                                {scheme.last_updated && (

                                    <div className="details-info-row">

                                        <span>
                                            Last Updated
                                        </span>

                                        <strong>

                                            {new Date(
                                                scheme.last_updated
                                            ).toLocaleDateString(
                                                "en-IN",
                                                {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric"
                                                }
                                            )}

                                        </strong>

                                    </div>

                                )}

                            </div>



                            {/* FARMER SUPPORT */}

                            <div className="details-support-card">

                                <div className="support-icon">
                                    🌾
                                </div>


                                <h3>
                                    Farmer Support
                                </h3>


                                <p>

                                    Explore government
                                    support available
                                    for farmers.

                                </p>


                                <button

                                    type="button"

                                    onClick={() =>
                                        navigate(
                                            "/government"
                                        )
                                    }

                                >

                                    Explore More Schemes

                                </button>

                            </div>

                        </aside>

                    </div>

                </div>

            </div>

        </>

    );

}


export default GovernmentSchemeDetails;