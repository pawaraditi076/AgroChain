
import {
    useEffect,
    useMemo,
    useState
} from "react";

import GovernmentCard
    from "../components/Government/GovernmentCard";

import GovernmentFilters
    from "../components/Government/GovernmentFilters";

import Navbar
    from "../components/Navbar";

import API
    from "../services/api";

import { useToast }
    from "../components/ToastProvider";

import "../styles/governmentServices.css";


function GovernmentServices() {

    // ==========================================
    // TOAST
    // ==========================================

    const {
        error: errorToast
    } = useToast();


    // ==========================================
    // GOVERNMENT SCHEMES
    // ==========================================

    const [
        governmentSchemes,
        setGovernmentSchemes
    ] = useState([]);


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
    // FILTER STATES
    // ==========================================

    const [search, setSearch] =
        useState("");

    const [state, setState] =
        useState("all");

    const [applicationMode, setApplicationMode] =
        useState("all");


    // ==========================================
    // FETCH GOVERNMENT SCHEMES
    // ==========================================

    useEffect(() => {

        const fetchGovernmentSchemes =
            async () => {

                try {

                    setLoading(true);
                    setError("");

                    const response =
                        await API.get("/government");

                    console.log(
                        "Government API Response:",
                        response.data
                    );

                    /*
                     * Supports:
                     * 1. Array response
                     * 2. Object containing data array
                     */

                    let schemes = [];

                    if (
                        Array.isArray(response.data)
                    ) {

                        schemes = response.data;

                    } else if (
                        Array.isArray(response.data?.data)
                    ) {

                        schemes = response.data.data;

                    }

                    setGovernmentSchemes(schemes);

                } catch (err) {

                    console.error(
                        "Government Schemes Error:",
                        err
                    );

                    console.error(
                        "Response:",
                        err.response?.data
                    );

                    const message =
                        err.response?.data?.message ||
                        "Unable to load government schemes.";

                    setError(message);
                    errorToast(message);

                } finally {

                    setLoading(false);

                }

            };

        fetchGovernmentSchemes();

    }, []);


    // ==========================================
    // GET UNIQUE STATES
    // ==========================================

    const states = useMemo(() => {

        const uniqueStates = [

            ...new Set(

                governmentSchemes

                    .map(
                        (scheme) => scheme.state_name
                    )

                    .filter(Boolean)

            )

        ];

        /*
         * Keep All India at the top.
         */

        return uniqueStates.sort((a, b) => {

            if (a === "All India") {
                return -1;
            }

            if (b === "All India") {
                return 1;
            }

            return a.localeCompare(b);

        });

    }, [governmentSchemes]);


    // ==========================================
    // GET UNIQUE APPLICATION MODES
    // ==========================================

    const applicationModes = useMemo(() => {
        return ["Online", "Offline", "Both"];
    }, []);


    // ==========================================
    // FILTER SCHEMES
    // ==========================================

    const filteredSchemes = useMemo(() => {

        const searchValue =
            search.trim().toLowerCase();

        return governmentSchemes.filter((scheme) => {

            // SEARCH

            const matchesSearch =

                !searchValue ||

                scheme.scheme_name
                    ?.toLowerCase()
                    .includes(searchValue) ||

                scheme.category
                    ?.toLowerCase()
                    .includes(searchValue) ||

                scheme.state_name
                    ?.toLowerCase()
                    .includes(searchValue) ||

                scheme.description
                    ?.toLowerCase()
                    .includes(searchValue);


            // STATE

            const matchesState =

                state === "all" ||

                scheme.state_name === state;


            // APPLICATION MODE
            const mode = String(scheme.application_mode || "").toLowerCase();
            const filterMode = applicationMode.toLowerCase();

            let matchesMode = false;
            if (filterMode === "all") {
                matchesMode = true;
            } else if (filterMode === "online") {
                matchesMode = mode.includes("online") || mode.includes("both") || mode.includes("portal") || mode.includes("csc");
            } else if (filterMode === "offline") {
                matchesMode = mode.includes("offline") || mode.includes("both") || mode.includes("bank") || mode.includes("office");
            } else if (filterMode === "both") {
                matchesMode = mode.includes("both") || (mode.includes("online") && mode.includes("offline")) || mode.includes("/") || mode.includes("and");
            } else {
                matchesMode = scheme.application_mode === applicationMode;
            }


            return (

                matchesSearch &&

                matchesState &&

                matchesMode

            );

        });

    }, [

        governmentSchemes,

        search,

        state,

        applicationMode

    ]);


    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    const handleClearFilters = () => {

        setSearch("");
        setState("all");
        setApplicationMode("all");

    };


    // ==========================================
    // RETRY
    // ==========================================

    const handleRetry = () => {

        window.location.reload();

    };


    return (

        <>

            {/* ==================================
                NAVBAR
            ================================== */}

            <Navbar />


            <div className="government-page">


                {/* ==================================
                    HERO SECTION
                ================================== */}

                <section className="government-hero">

                    <div className="government-hero-content">

                        <div className="government-hero-icon">
                            🏛️
                        </div>

                        <div>

                            <span className="government-hero-label">
                                GOVERNMENT SERVICES
                            </span>

                            <h1>
                                Government Schemes
                                &amp; Services
                            </h1>

                            <p>
                                Discover government schemes,
                                financial assistance, crop
                                insurance and other benefits
                                available for farmers.
                            </p>

                        </div>

                    </div>


                    <div className="government-hero-badge">

                        <span>
                            🌾
                        </span>

                        <div>

                            <strong>
                                Farmer Support
                            </strong>

                            <small>
                                Find schemes that
                                match your needs
                            </small>

                        </div>

                    </div>

                </section>


                {/* ==================================
                    MAIN CONTENT
                ================================== */}

                <main className="government-main">


                    {/* ==================================
                        PAGE HEADING
                    ================================== */}

                    <div className="government-heading">

                        <div>

                            <span className="government-section-label">
                                EXPLORE SERVICES
                            </span>

                            <h2>
                                Available Government Schemes
                            </h2>

                            <p>
                                Search and filter schemes
                                to find the right government
                                support for you.
                            </p>

                        </div>


                        <div className="government-total-count">

                            <strong>
                                {loading
                                    ? "—"
                                    : filteredSchemes.length}
                            </strong>

                            <span>
                                {filteredSchemes.length === 1
                                    ? "Scheme"
                                    : "Schemes"}
                            </span>

                        </div>

                    </div>


                    {/* ==================================
                        LOADING
                    ================================== */}

                    {loading && (

                        <div className="government-loading">

                            <div className="government-loading-icon">
                                🌾
                            </div>

                            <h3>
                                Loading Government Schemes...
                            </h3>

                            <p>
                                Please wait while we
                                fetch the latest schemes.
                            </p>

                        </div>

                    )}


                    {/* ==================================
                        ERROR
                    ================================== */}

                    {!loading && error && (

                        <div className="government-error">

                            <div className="government-error-icon">
                                ⚠️
                            </div>

                            <h3>
                                Unable to Load Schemes
                            </h3>

                            <p>
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={handleRetry}
                            >
                                Try Again
                            </button>

                        </div>

                    )}


                    {/* ==================================
                        FILTERS
                        STATE + APPLICATION MODE
                    ================================== */}

                    {!loading &&
                        !error &&
                        governmentSchemes.length > 0 && (

                            <GovernmentFilters

                                search={search}
                                setSearch={setSearch}

                                state={state}
                                setState={setState}

                                applicationMode={applicationMode}
                                setApplicationMode={setApplicationMode}

                                states={states}
                                applicationModes={applicationModes}

                                onClear={handleClearFilters}

                            />

                        )}


                    {/* ==================================
                        ACTIVE FILTER INFO
                    ================================== */}

                    {!loading &&
                        !error &&
                        (
                            search ||
                            state !== "all" ||
                            applicationMode !== "all"
                        ) && (

                            <div className="government-active-filter">

                                <span>

                                    🔎 Showing{" "}

                                    <strong>
                                        {filteredSchemes.length}
                                    </strong>{" "}

                                    matching scheme
                                    {filteredSchemes.length !== 1
                                        ? "s"
                                        : ""}

                                </span>

                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                >
                                    Clear
                                </button>

                            </div>

                        )}


                    {/* ==================================
                        SCHEME GRID
                    ================================== */}

                    {!loading &&
                        !error &&
                        filteredSchemes.length > 0 && (

                            <div className="government-grid">

                                {filteredSchemes.map((scheme) => (

                                    <GovernmentCard
                                        key={scheme.scheme_id}
                                        scheme={scheme}
                                    />

                                ))}

                            </div>

                        )}


                    {/* ==================================
                        EMPTY STATE: NO MATCHES
                    ================================== */}

                    {!loading &&
                        !error &&
                        governmentSchemes.length > 0 &&
                        filteredSchemes.length === 0 && (

                            <div className="government-empty">

                                <div className="government-empty-icon">
                                    🔍
                                </div>

                                <h3>
                                    No Government Schemes Found
                                </h3>

                                <p>
                                    We couldn't find any
                                    scheme matching your
                                    search or selected
                                    filters.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                >
                                    Clear Filters
                                </button>

                            </div>

                        )}


                    {/* ==================================
                        EMPTY STATE: NO BACKEND DATA
                    ================================== */}

                    {!loading &&
                        !error &&
                        governmentSchemes.length === 0 && (

                            <div className="government-empty">

                                <div className="government-empty-icon">
                                    🏛️
                                </div>

                                <h3>
                                    No Government Schemes Available
                                </h3>

                                <p>
                                    Government scheme
                                    information is currently
                                    unavailable.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleRetry}
                                >
                                    Refresh
                                </button>

                            </div>

                        )}

                </main>

            </div>

        </>

    );

}


export default GovernmentServices;
