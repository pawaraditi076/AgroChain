import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import BuyerTable from "../components/Admin/BuyerTable";

import API from "../services/api";

import { useToast } from "../components/ToastProvider";

import "../styles/adminBuyers.css";


function AdminBuyers() {

    const navigate = useNavigate();

    const {
        error: errorToast
    } = useToast();


    const [buyers, setBuyers] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");


    // ==========================================
    // FETCH BUYERS
    // ==========================================

    const fetchBuyers = async () => {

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


            const response = await API.get(
                "/admin/buyers",
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            console.log(
                "Admin Buyers:",
                response.data
            );


            if (response.data.success) {

                setBuyers(
                    response.data.data || []
                );

            } else {

                setBuyers([]);

                const message =
                    response.data.message ||
                    "Failed to load buyers.";

                setError(message);

                errorToast(message);

            }

        } catch (err) {

            console.error(
                "Admin Buyers Error:",
                err.response?.data ||
                err.message
            );


            setBuyers([]);

            const message =
                err.response?.data?.message ||
                "Unable to load buyers.";

            setError(message);

            errorToast(message);

        } finally {

            setLoading(false);

        }

    };


    // ==========================================
    // INITIAL LOAD
    // ==========================================

    useEffect(() => {

        fetchBuyers();

        const refreshInterval =
            setInterval(() => {

                fetchBuyers();

            }, 15000);


        return () => {

            clearInterval(
                refreshInterval
            );

        };

    }, []);


    // ==========================================
    // SEARCH
    // ==========================================

    const filteredBuyers = useMemo(() => {

        const value =
            search.trim().toLowerCase();


        if (!value) {

            return buyers;

        }


        return buyers.filter(
            (buyer) => {

                return (

                    String(
                        buyer.user_id
                    )
                        .toLowerCase()
                        .includes(value)

                    ||

                    buyer.full_name
                        ?.toLowerCase()
                        .includes(value)

                    ||

                    buyer.email
                        ?.toLowerCase()
                        .includes(value)

                    ||

                    buyer.phone
                        ?.toLowerCase()
                        .includes(value)

                    ||

                    buyer.village
                        ?.toLowerCase()
                        .includes(value)

                );

            }
        );

    }, [buyers, search]);


    // ==========================================
    // VIEW BUYER
    // ==========================================

    const handleViewBuyer = (buyer) => {

        navigate(
            `/admin/buyers/${buyer.user_id}`
        );

    };


    // ==========================================
    // BACK
    // ==========================================

    const handleBack = () => {

        navigate("/admin");

    };


    // ==========================================
    // DATE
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


            <main className="admin-buyers-page">


                {/* HEADER */}

                <section className="admin-buyers-header">

                    <div>

                        <button
                            type="button"
                            className="admin-buyer-back-btn"
                            onClick={handleBack}
                        >

                            ← Back to Dashboard

                        </button>


                        <p className="admin-buyer-label">

                            ADMINISTRATION

                        </p>


                        <h1>

                            Buyer Management

                        </h1>


                        <p className="admin-buyer-subtitle">

                            View and manage buyers
                            registered on the SmartFarm platform.

                        </p>

                    </div>


                    <div className="admin-buyer-count">

                        <strong>
                            {buyers.length}
                        </strong>

                        <span>

                            {buyers.length === 1
                                ? "Buyer"
                                : "Buyers"}

                        </span>

                    </div>

                </section>



                {/* TOOLBAR */}

                <section className="admin-buyers-toolbar">

                    <div className="admin-buyer-search">

                        <span>
                            🔍
                        </span>


                        <input
                            type="text"
                            placeholder="Search by name, email, phone, village or ID..."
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
                        className="admin-buyer-refresh-btn"
                        onClick={fetchBuyers}
                        disabled={loading}
                    >

                        ↻ Refresh

                    </button>

                </section>



                {/* ERROR */}

                {error && (

                    <div className="admin-buyers-error">

                        ⚠️ {error}

                    </div>

                )}



                {/* RESULTS */}

                {!loading && !error && (

                    <div className="admin-buyer-results">

                        Showing{" "}

                        <strong>
                            {filteredBuyers.length}
                        </strong>

                        {" "}of{" "}

                        <strong>
                            {buyers.length}
                        </strong>

                        {" "}buyers

                    </div>

                )}



                {/* LOADING */}

                {loading ? (

                    <div className="admin-buyers-empty">

                        <div className="admin-buyers-empty-icon">

                            🛒

                        </div>


                        <h3>

                            Loading buyers...

                        </h3>


                        <p>

                            Please wait while
                            we fetch the buyer list.

                        </p>

                    </div>

                ) : filteredBuyers.length === 0 ? (

                    <div className="admin-buyers-empty">

                        <div className="admin-buyers-empty-icon">

                            🔍

                        </div>


                        <h3>

                            No Buyers Found

                        </h3>


                        <p>

                            No buyer matches
                            your search.

                        </p>


                        {search && (

                            <button
                                type="button"
                                className="admin-clear-buyer-search"
                                onClick={() =>
                                    setSearch("")
                                }
                            >

                                Clear Search

                            </button>

                        )}

                    </div>

                ) : (

                    <BuyerTable
                        buyers={filteredBuyers}
                        onView={handleViewBuyer}
                        formatDate={formatDate}
                    />

                )}

            </main>

        </>

    );

}


export default AdminBuyers;