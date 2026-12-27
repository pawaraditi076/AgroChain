import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";

import { useToast } from "../components/ToastProvider";

import "../styles/adminBuyerDetails.css";


function AdminBuyerDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const {
        error: errorToast
    } = useToast();


    // ==========================================
    // STATE
    // ==========================================

    const [buyer, setBuyer] =
        useState(null);

    const [address, setAddress] =
        useState(null);

    const [orders, setOrders] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    // ==========================================
    // FETCH BUYER DETAILS
    // ==========================================

    const fetchBuyerDetails = async () => {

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

                    `/admin/buyers/${id}`,

                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }

                );


            console.log(
                "Buyer Details:",
                response.data
            );


            if (
                response.data.success
            ) {

                const data =
                    response.data.data;


                setBuyer(
                    data.buyer || null
                );


                setAddress(
                    data.address || null
                );


                setOrders(
                    data.orders || []
                );

            }

            else {

                const message =
                    response.data.message ||
                    "Unable to load buyer.";

                setError(message);

                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Buyer Details Error:",
                err.response?.data ||
                err.message
            );


            const message =

                err.response?.data?.message ||

                "Unable to load buyer details.";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // LOAD
    // ==========================================

    useEffect(() => {

        fetchBuyerDetails();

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
                    month: "short",
                    year: "numeric"
                }
            );

    };


    // ==========================================
    // FORMAT DATE + TIME
    // ==========================================

    const formatDateTime = (date) => {

        if (!date) {

            return "-";

        }


        return new Date(date)
            .toLocaleString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

    };


    // ==========================================
    // FORMAT MONEY
    // ==========================================

    const formatMoney = (amount) => {

        return (
            Number(amount) || 0
        ).toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            }
        );

    };


    // ==========================================
    // STATUS
    // ==========================================

    const getStatusClass = (
        status
    ) => {

        if (status === "completed") {

            return "completed";

        }

        if (status === "accepted") {

            return "accepted";

        }

        if (status === "rejected") {

            return "rejected";

        }

        if (status === "cancelled") {

            return "cancelled";

        }

        return "pending";

    };


    const getStatusText = (
        status
    ) => {

        if (!status) {

            return "Pending";

        }


        return (
            status.charAt(0).toUpperCase() +
            status.slice(1)
        );

    };


    // ==========================================
    // BACK
    // ==========================================

    const handleBack = () => {

        navigate(
            "/admin/buyers"
        );

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <>

                <Navbar />

                <main className="admin-buyer-details-page">

                    <div className="admin-buyer-details-loading">

                        <div className="buyer-loading-icon">
                            🛒
                        </div>

                        <h3>
                            Loading buyer details...
                        </h3>

                        <p>
                            Please wait while we
                            fetch the buyer information.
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
        !buyer
    ) {

        return (

            <>

                <Navbar />

                <main className="admin-buyer-details-page">

                    <div className="admin-buyer-details-error">

                        <div>
                            ⚠️
                        </div>

                        <h2>
                            Buyer Not Found
                        </h2>

                        <p>
                            {
                                error ||
                                "The requested buyer could not be found."
                            }
                        </p>

                        <button
                            type="button"
                            onClick={handleBack}
                        >
                            ← Back to Buyers
                        </button>

                    </div>

                </main>

            </>

        );

    }


    return (

        <>

            <Navbar />


            <main className="admin-buyer-details-page">


                {/* ==================================
                    BACK
                ================================== */}

                <button
                    type="button"
                    className="admin-buyer-details-back"
                    onClick={handleBack}
                >
                    ← Back to Buyers
                </button>



                {/* ==================================
                    HEADER
                ================================== */}

                <section className="admin-buyer-profile-header">

                    <div className="admin-buyer-profile-main">

                        <div className="admin-buyer-large-avatar">

                            {
                                buyer.full_name
                                    ?.charAt(0)
                                    ?.toUpperCase() ||
                                "B"
                            }

                        </div>


                        <div>

                            <p className="admin-buyer-details-label">
                                BUYER PROFILE
                            </p>

                            <h1>
                                {
                                    buyer.full_name ||
                                    "Buyer"
                                }
                            </h1>

                            <p>
                                Buyer ID: #
                                {buyer.user_id}
                            </p>

                        </div>

                    </div>


                    <div className="admin-buyer-order-summary">

                        <strong>
                            {orders.length}
                        </strong>

                        <span>
                            Total Orders
                        </span>

                    </div>

                </section>



                {/* ==================================
                    PERSONAL INFORMATION
                ================================== */}

                <section className="admin-buyer-details-section">

                    <div className="admin-buyer-section-heading">

                        <div>

                            <p>
                                BUYER INFORMATION
                            </p>

                            <h2>
                                Account Details
                            </h2>

                        </div>

                    </div>


                    <div className="admin-buyer-info-grid">


                        {/* EMAIL */}

                        <div className="admin-buyer-info-card">

                            <span>
                                📧
                            </span>

                            <div>

                                <small>
                                    Email Address
                                </small>

                                <strong>
                                    {
                                        buyer.email ||
                                        "-"
                                    }
                                </strong>

                            </div>

                        </div>


                        {/* PHONE */}

                        <div className="admin-buyer-info-card">

                            <span>
                                📱
                            </span>

                            <div>

                                <small>
                                    Phone Number
                                </small>

                                <strong>
                                    {
                                        buyer.phone?.trim() ||
                                        "-"
                                    }
                                </strong>

                            </div>

                        </div>


                        {/* VILLAGE */}

                        <div className="admin-buyer-info-card">

                            <span>
                                📍
                            </span>

                            <div>

                                <small>
                                    Village
                                </small>

                                <strong>
                                    {
                                        buyer.village?.trim() ||
                                        "Not provided"
                                    }
                                </strong>

                            </div>

                        </div>


                        {/* REGISTERED */}

                        <div className="admin-buyer-info-card">

                            <span>
                                📅
                            </span>

                            <div>

                                <small>
                                    Registered On
                                </small>

                                <strong>
                                    {
                                        formatDate(
                                            buyer.created_at
                                        )
                                    }
                                </strong>

                            </div>

                        </div>

                    </div>

                </section>



                {/* ==================================
                    SAVED ADDRESS
                ================================== */}

                <section className="admin-buyer-details-section">

                    <div className="admin-buyer-section-heading">

                        <div>

                            <p>
                                DELIVERY INFORMATION
                            </p>

                            <h2>
                                Saved Address
                            </h2>

                        </div>

                    </div>


                    {!address ? (

                        <div className="admin-buyer-no-address">

                            <div>
                                📍
                            </div>

                            <h3>
                                No Saved Address
                            </h3>

                            <p>
                                This buyer has not
                                saved a delivery address.
                            </p>

                        </div>

                    ) : (

                        <div className="admin-buyer-address-card">


                            <div className="admin-address-header">

                                <div className="admin-address-icon">
                                    📍
                                </div>

                                <div>

                                    <strong>
                                        {
                                            address.delivery_name
                                        }
                                    </strong>

                                    <span>
                                        Saved Delivery Address
                                    </span>

                                </div>

                            </div>


                            <div className="admin-address-grid">


                                <div>

                                    <small>
                                        Phone
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_phone
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        Address
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_address
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        Village
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_village
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        Taluka
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_taluka
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        District
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_district
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        State
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_state
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        Pincode
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_pincode
                                        }
                                    </strong>

                                </div>


                                <div>

                                    <small>
                                        Instructions
                                    </small>

                                    <strong>
                                        {
                                            address.delivery_instructions ||
                                            "No instructions"
                                        }
                                    </strong>

                                </div>

                            </div>

                        </div>

                    )}

                </section>



                {/* ==================================
                    ORDER HISTORY
                ================================== */}

                <section className="admin-buyer-details-section">

                    <div className="admin-buyer-section-heading">

                        <div>

                            <p>
                                PURCHASE ACTIVITY
                            </p>

                            <h2>
                                Order History
                            </h2>

                        </div>


                        <span className="admin-order-count-badge">

                            {orders.length}

                            {" "}

                            {
                                orders.length === 1
                                    ? "Order"
                                    : "Orders"
                            }

                        </span>

                    </div>


                    {orders.length === 0 ? (

                        <div className="admin-buyer-no-orders">

                            <div>
                                📦
                            </div>

                            <h3>
                                No Orders Yet
                            </h3>

                            <p>
                                This buyer has not
                                placed any orders.
                            </p>

                        </div>

                    ) : (

                        <div className="admin-buyer-orders-wrapper">

                            <table className="admin-buyer-orders-table">

                                <thead>

                                    <tr>

                                        <th>
                                            Order
                                        </th>

                                        <th>
                                            Crop
                                        </th>

                                        <th>
                                            Farmer
                                        </th>

                                        <th>
                                            Quantity
                                        </th>

                                        <th>
                                            Total
                                        </th>

                                        <th>
                                            Status
                                        </th>

                                        <th>
                                            Ordered On
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {orders.map(
                                        (order) => (

                                            <tr
                                                key={
                                                    order.order_id
                                                }
                                            >

                                                <td>

                                                    <strong>
                                                        #
                                                        {
                                                            order.order_id
                                                        }
                                                    </strong>

                                                </td>


                                                <td>

                                                    <strong>
                                                        {
                                                            order.crop_name ||
                                                            "Crop"
                                                        }
                                                    </strong>

                                                </td>


                                                <td>

                                                    {
                                                        order.farmer_name ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        Number(
                                                            order.quantity
                                                        )
                                                    }

                                                    {" "}

                                                    {
                                                        order.unit ||
                                                        "Kg"
                                                    }

                                                </td>


                                                <td>

                                                    <strong className="admin-order-total">

                                                        ₹

                                                        {
                                                            formatMoney(
                                                                order.total_amount
                                                            )
                                                        }

                                                    </strong>

                                                </td>


                                                <td>

                                                    <span

                                                        className={
                                                            `admin-order-status ${getStatusClass(
                                                                order.status
                                                            )}`
                                                        }

                                                    >

                                                        {
                                                            getStatusText(
                                                                order.status
                                                            )
                                                        }

                                                    </span>

                                                </td>


                                                <td>

                                                    <span className="admin-order-date">

                                                        {
                                                            formatDateTime(
                                                                order.order_date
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


            </main>

        </>

    );

}


export default AdminBuyerDetails;