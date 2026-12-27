import { useNavigate } from "react-router-dom";

import "../../styles/governmentCard.css";


function GovernmentCard({ scheme }) {

    const navigate = useNavigate();


    // ==========================================
    // VIEW DETAILS
    // ==========================================

    const handleViewDetails = () => {

        navigate(
            `/government/${scheme.scheme_id}`
        );

    };


    // ==========================================
    // APPLY NOW
    // ==========================================

    const handleApply = () => {

        if (scheme.official_link) {

            window.open(
                scheme.official_link,
                "_blank",
                "noopener,noreferrer"
            );

        }

    };


    // ==========================================
    // STATE LABEL
    // ==========================================

    const isAllIndia =
        scheme.state_name === "All India";


    return (

        <article className="government-card">


            {/* ==================================
                CARD TOP
            ================================== */}

            <div className="government-card-top">


                {/* ICON */}

                <div className="government-card-icon">

                    🏛️

                </div>


                {/* STATUS */}

                <span
                    className={
                        scheme.status === "Active"
                            ? "government-status active"
                            : "government-status"
                    }
                >

                    {scheme.status ||
                        "Available"}

                </span>

            </div>



            {/* ==================================
                SCHEME NAME
            ================================== */}

            <h3 className="government-card-title">

                {scheme.scheme_name}

            </h3>



            {/* ==================================
                LOCATION + CATEGORY
            ================================== */}

            <div className="government-card-tags">


                {/* LOCATION */}

                <span className="government-state-tag">

                    {isAllIndia
                        ? "🇮🇳 All India"
                        : `📍 ${scheme.state_name}`}

                </span>


                {/* CATEGORY */}

                {scheme.category && (

                    <span className="government-category-tag">

                        {scheme.category}

                    </span>

                )}

            </div>



            {/* ==================================
                APPLICATION MODE
            ================================== */}

            {scheme.application_mode && (

                <div className="government-application-mode">

                    <span>
                        Application:
                    </span>

                    <strong>
                        {scheme.application_mode}
                    </strong>

                </div>

            )}



            {/* ==================================
                DESCRIPTION
            ================================== */}

            <p className="government-card-description">

                {scheme.description ||
                    "Government support scheme for eligible farmers."}

            </p>



            {/* ==================================
                BENEFITS
            ================================== */}

            {scheme.benefits && (

                <div className="government-card-benefits">

                    <strong>
                        Key Benefit
                    </strong>

                    <p>
                        {scheme.benefits}
                    </p>

                </div>

            )}



            {/* ==================================
                ACTIONS
            ================================== */}

            <div className="government-card-actions">


                <button

                    type="button"

                    className="government-view-btn"

                    onClick={
                        handleViewDetails
                    }

                >

                    View Details

                    <span>
                        →
                    </span>

                </button>


                {scheme.official_link && (

                    <button

                        type="button"

                        className="government-apply-btn"

                        onClick={
                            handleApply
                        }

                    >

                        Apply Now ↗

                    </button>

                )}

            </div>



            {/* ==================================
                LAST UPDATED
            ================================== */}

            {scheme.last_updated && (

                <div className="government-card-footer">

                    Last updated:

                    {" "}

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

                </div>

            )}

        </article>

    );

}


export default GovernmentCard;