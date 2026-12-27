import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import FarmerOrders from "../components/FarmerOrders";
import Navbar from "../components/Navbar";
import DashboardCards from "../components/DashboardCards";
import CropCard from "../components/CropCard";
import AddCropModal from "../components/AddCropModal";
import EditCropModal from "../components/EditCropModal";

import API from "../services/api";
import { useToast } from "../components/ToastProvider";

import "../styles/farmerDashboard.css";


function FarmerDashboard() {

    // =====================================
    // NAVIGATION
    // =====================================

    const navigate = useNavigate();


    // =====================================
    // TOAST NOTIFICATIONS
    // =====================================

    const {
        success,
        error: errorToast,
        warning,
        info
    } = useToast();


    // =====================================
    // LOGGED-IN FARMER
    // =====================================

    const storedUser =
        localStorage.getItem("user");

    const farmer = storedUser
        ? JSON.parse(storedUser)
        : null;


    // =====================================
    // DASHBOARD DATA
    // =====================================

    const [dashboard, setDashboard] = useState({

        activeListings: 0,

        totalSales: 0,

        buyerInquiries: 0,

        rating: 0

    });

    const [dashboardLoading, setDashboardLoading] =
        useState(true);


    // =====================================
    // CROPS
    // =====================================

    const [crops, setCrops] = useState([]);


    // =====================================
    // MODALS
    // =====================================

    const [showAddModal, setShowAddModal] =
        useState(false);

    const [showEditModal, setShowEditModal] =
        useState(false);

    const [selectedCrop, setSelectedCrop] =
        useState(null);

    const [totalRatings, setTotalRatings] =
        useState(0);


    // =====================================
    // DELETE CONFIRMATION
    // =====================================

    const [showDeleteConfirm, setShowDeleteConfirm] =
        useState(false);

    const [cropToDelete, setCropToDelete] =
        useState(null);


    // =====================================
    // LOADING
    // =====================================

    const [cropLoading, setCropLoading] =
        useState(true);


    // =====================================
    // GET TOKEN
    // =====================================

    const getToken = () => {

        return localStorage.getItem("token");

    };


    // =====================================
    // GET AUTH CONFIG
    // =====================================

    const getAuthConfig = () => {

        const token = getToken();

        return {

            headers: {

                Authorization:
                    `Bearer ${token}`

            }

        };

    };


    // =====================================
    // FETCH DASHBOARD
    // =====================================

    const fetchDashboard = async () => {

        try {

            const token =
                localStorage.getItem("token");


            if (!token) {

                console.log(
                    "No authentication token found"
                );

                return;

            }


            const response = await API.get(

                "/dashboard/farmer",

                {
                    headers: {

                        Authorization:
                            `Bearer ${token}`

                    }

                }

            );


            console.log(
                "Farmer Dashboard:",
                response.data
            );


            if (response.data.success) {

                const data =
                    response.data.data;


                setDashboard({

                    activeListings:
                        Number(
                            data.activeListings ??
                            data.active_listings ??
                            0
                        ),

                    totalSales:
                        Number(
                            data.totalSales ??
                            data.total_sales ??
                            0
                        ),

                    buyerInquiries:
                        Number(
                            data.buyerInquiries ??
                            data.buyer_inquiries ??
                            0
                        ),

                    rating:
                        Number(
                            data.rating ??
                            data.average_rating ??
                            0
                        )

                });

            }

        }

        catch (error) {

            console.error(
                "Dashboard Error:",
                error.response?.data ||
                error.message
            );

        }

        finally {

            setDashboardLoading(false);

        }

    };


    // =====================================
    // FETCH FARMER CROPS
    // =====================================

    const fetchCrops = async () => {

        try {

            setCropLoading(true);


            const response =
                await API.get(
                    "/crops",
                    getAuthConfig()
                );


            setCrops(
                response.data?.data || []
            );

        }

        catch (error) {

            console.error(
                "Crop Fetch Error:",
                error.response?.data ||
                error.message
            );


            setCrops([]);

        }

        finally {

            setCropLoading(false);

        }

    };


    // =====================================
    // INITIAL LOAD
    // =====================================

    useEffect(() => {

        fetchDashboard();

        fetchCrops();


        const refreshInterval =
            setInterval(() => {

                fetchDashboard();

                fetchCrops();

            }, 5000);


        return () => {

            clearInterval(
                refreshInterval
            );

        };

    }, []);

// =====================================
// ADD CROP
// =====================================

const addCrop = async (cropData) => {

    try {

        // =================================
        // CREATE FORM DATA
        // =================================

        const formData = new FormData();


        // =================================
        // ADD CROP DETAILS
        // =================================

        formData.append(
            "crop_name",
            cropData.crop_name
        );

        formData.append(
            "category",
            cropData.category
        );

        formData.append(
            "quantity",
            cropData.quantity
        );

        formData.append(
            "unit",
            cropData.unit
        );

        formData.append(
            "price",
            cropData.price
        );

        formData.append(
            "description",
            cropData.description || ""
        );


        // =================================
        // ADD IMAGE
        // =================================

        if (cropData.image) {

            formData.append(
                "image",
                cropData.image
            );

        }


        // =================================
        // DEBUG
        // =================================

        console.log(
            "Adding crop with image:",
            cropData.image
        );


        // =================================
        // API REQUEST
        // =================================

        await API.post(

            "/crops",

            formData,

            getAuthConfig()

        );


        // =================================
        // CLOSE MODAL
        // =================================

        setShowAddModal(false);


        // =================================
        // REFRESH DATA
        // =================================

        await fetchCrops();

        await fetchDashboard();


        // =================================
        // SUCCESS TOAST
        // =================================

        success(
            "Crop added successfully!"
        );

    }

    catch (error) {

        console.error(
            "Add Crop Error:",
            error.response?.data ||
            error.message
        );


        errorToast(
            error.response?.data?.message ||
            "Failed to add crop"
        );

    }

};


    // =====================================
    // OPEN EDIT MODAL
    // =====================================

    const openEditModal = (crop) => {

        setSelectedCrop(crop);

        setShowEditModal(true);

    };
    
    // =====================================
// UPDATE CROP
// =====================================

const updateCrop = async (updatedCrop) => {

    try {

        // =================================
        // CREATE FORM DATA
        // =================================

        const formData = new FormData();


        // =================================
        // CROP DETAILS
        // =================================

        formData.append(
            "crop_name",
            updatedCrop.crop_name
        );

        formData.append(
            "category",
            updatedCrop.category
        );

        formData.append(
            "quantity",
            updatedCrop.quantity
        );

        formData.append(
            "unit",
            updatedCrop.unit
        );

        formData.append(
            "price",
            updatedCrop.price
        );

        formData.append(
            "description",
            updatedCrop.description || ""
        );


        // =================================
        // NEW IMAGE
        // =================================

        if (updatedCrop.image) {

            formData.append(
                "image",
                updatedCrop.image
            );

        }


        // =================================
        // DEBUG
        // =================================

        console.log(
            "Updating crop:",
            updatedCrop.crop_id
        );

        console.log(
            "New image:",
            updatedCrop.image
        );


        // =================================
        // API REQUEST
        // =================================

        await API.put(

            `/crops/${updatedCrop.crop_id}`,

            formData,

            getAuthConfig()

        );


        // =================================
        // CLOSE MODAL
        // =================================

        setShowEditModal(false);

        setSelectedCrop(null);


        // =================================
        // REFRESH
        // =================================

        await fetchCrops();

        await fetchDashboard();


        // =================================
        // SUCCESS TOAST
        // =================================

        success(
            "Crop updated successfully!"
        );

    }

    catch (error) {

        console.error(
            "Update Crop Error:",
            error.response?.data ||
            error.message
        );


        errorToast(
            error.response?.data?.message ||
            "Failed to update crop"
        );

    }

};



    // =====================================
    // OPEN DELETE CONFIRMATION
    // =====================================

    const deleteCrop = (cropId) => {

        setCropToDelete(cropId);

        setShowDeleteConfirm(true);

    };


    // =====================================
    // CONFIRM DELETE CROP
    // =====================================

    const confirmDeleteCrop = async () => {

        if (!cropToDelete) {

            return;

        }


        try {

            await API.delete(

                `/crops/${cropToDelete}`,

                getAuthConfig()

            );


            // Immediately refresh

            await fetchCrops();

            await fetchDashboard();


            // SUCCESS TOAST

            success(
                "Crop deleted successfully!"
            );


            setShowDeleteConfirm(false);

            setCropToDelete(null);

        }

        catch (error) {

            console.error(
                "Delete Crop Error:",
                error.response?.data ||
                error.message
            );


            // ERROR TOAST

            errorToast(
                error.response?.data?.message ||
                "Failed to delete crop"
            );

        }

    };


    // =====================================
    // CANCEL DELETE
    // =====================================

    const cancelDelete = () => {

        setShowDeleteConfirm(false);

        setCropToDelete(null);

    };


    // =====================================
    // CLOSE EDIT MODAL
    // =====================================

    const closeEditModal = () => {

        setShowEditModal(false);

        setSelectedCrop(null);

    };


    // =====================================
    // FARMER NAME
    // =====================================

    const farmerName =
        farmer?.full_name ||
        farmer?.name ||
        "Farmer";


    // =====================================
    // NOTIFICATION
    // =====================================

    const openNotifications = () => {

        navigate(
            "/farmer-notifications"
        );

    };


    // =====================================
    // FETCH RATING SUMMARY
    // =====================================

    const fetchRatingSummary = async () => {

        try {

            const token =
                localStorage.getItem("token");


            const response = await API.get(

                "/ratings/farmer",

                {
                    headers: {

                        Authorization:
                            `Bearer ${token}`

                    }
                }

            );


            if (response.data.success) {

                const data =
                    response.data.data;


                setDashboard(prev => ({

                    ...prev,

                    rating:
                        Number(
                            data.average_rating
                        ) || 0

                }));


                setTotalRatings(

                    Number(
                        data.total_ratings
                    ) || 0

                );

            }

        }

        catch (error) {

            console.error(
                "Rating Summary Error:",
                error.response?.data ||
                error.message
            );

        }

    };


    // =====================================
    // UI
    // =====================================

    return (

        <>

            {/* =================================
                NAVBAR
            ================================= */}

            <Navbar />


            <main className="farmer-dashboard">


                {/* =================================
                    FARMER HEADER
                ================================= */}

                <section className="farmer-header">


                    {/* LEFT SIDE */}

                    <div className="farmer-welcome-content">

                        <p className="farmer-label">

                            🌱 FARMER DASHBOARD

                        </p>


                        <h1>

                            Welcome,{" "}

                            {farmerName}!

                        </h1>


                        <p className="farmer-subtitle">

                            Manage your crop listings
                            and track your farming activity.

                        </p>

                    </div>


                    {/* RIGHT SIDE
                        NOTIFICATION BUTTON
                    */}

                    <button
                        type="button"
                        className="farmer-notification-btn"
                        onClick={
                            openNotifications
                        }
                    >

                        🔔

                        <span>
                            Notifications
                        </span>

                    </button>


                </section>



                {/* =================================
                    DASHBOARD CARDS
                ================================= */}

                <DashboardCards
                    dashboard={dashboard}
                />



                {/* =================================
                    CROP LISTINGS
                ================================= */}

                <section className="crop-listing-section">


                    {/* =================================
                        LISTING HEADER
                    ================================= */}

                    <div className="listing-header">


                        <div>

                            <p className="listing-label">

                                YOUR FARM

                            </p>


                            <h2>

                                Your Crop Listings

                            </h2>


                            <p>

                                Manage the crops you
                                currently have available
                                for buyers.

                            </p>

                        </div>


                        {/* ADD CROP */}

                        <button
                            type="button"
                            className="add-crop-outline"
                            onClick={() =>
                                setShowAddModal(true)
                            }
                        >

                            + Add Crop

                        </button>


                    </div>



                    {/* =================================
                        LOADING
                    ================================= */}

                    {cropLoading ? (

                        <div className="empty-state">

                            <div className="empty-icon">

                                🌱

                            </div>


                            <h3>

                                Loading your crops...

                            </h3>


                            <p>

                                Please wait while we
                                load your crop listings.

                            </p>

                        </div>


                    ) : crops.length === 0 ? (


                        /* =================================
                           NO CROPS
                        ================================= */

                        <div className="empty-state">


                            <div className="empty-icon">

                                🌱

                            </div>


                            <h3>

                                No Crop Listings Yet

                            </h3>


                            <p>

                                Add your first crop and
                                start connecting with buyers.

                            </p>


                            <button
                                type="button"
                                className="add-crop-btn"
                                onClick={() =>
                                    setShowAddModal(true)
                                }
                            >

                                + Add Your First Crop

                            </button>


                        </div>


                    ) : (


                        /* =================================
                           CROP CARDS
                        ================================= */

                        <div className="crop-grid">


                            {crops.map((crop) => (

                                <CropCard

                                    key={
                                        crop.crop_id
                                    }

                                    crop={
                                        crop
                                    }

                                    onEdit={
                                        openEditModal
                                    }

                                    onDelete={
                                        deleteCrop
                                    }

                                />

                            ))}


                        </div>

                    )}

                </section>



                {/* =================================
                    ORDERS FROM BUYERS
                ================================= */}

                <section className="farmer-orders-section">

                    <FarmerOrders />

                </section>


            </main>



            {/* =====================================
                ADD CROP MODAL
            ===================================== */}

            {showAddModal && (

                <AddCropModal

                    closeModal={() =>
                        setShowAddModal(false)
                    }

                    addCrop={
                        addCrop
                    }

                />

            )}



            {/* =====================================
                EDIT CROP MODAL
            ===================================== */}

            {showEditModal &&
                selectedCrop && (

                    <EditCropModal

                        crop={
                            selectedCrop
                        }

                        closeModal={
                            closeEditModal
                        }

                        updateCrop={
                            updateCrop
                        }

                    />

                )}



            {/* =====================================
                DELETE CONFIRMATION MODAL
            ===================================== */}

            {showDeleteConfirm && (

                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        background:
                            "rgba(0, 0, 0, 0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                        padding: "20px"
                    }}
                >

                    <div
                        style={{
                            width: "100%",
                            maxWidth: "430px",
                            background: "#ffffff",
                            borderRadius: "18px",
                            padding: "30px",
                            boxShadow:
                                "0 20px 60px rgba(0, 0, 0, 0.25)",
                            textAlign: "center"
                        }}
                    >

                        {/* ICON */}

                        <div
                            style={{
                                width: "60px",
                                height: "60px",
                                margin:
                                    "0 auto 18px",
                                borderRadius: "50%",
                                background:
                                    "#fee2e2",
                                color:
                                    "#dc2626",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "28px"
                            }}
                        >
                            🗑️
                        </div>


                        {/* TITLE */}

                        <h2
                            style={{
                                margin:
                                    "0 0 10px",
                                color: "#222"
                            }}
                        >
                            Delete Crop?
                        </h2>


                        {/* MESSAGE */}

                        <p
                            style={{
                                margin:
                                    "0 0 25px",
                                color: "#666",
                                lineHeight: "1.5"
                            }}
                        >
                            Are you sure you want
                            to delete this crop?
                            This action cannot
                            be undone.
                        </p>


                        {/* BUTTONS */}

                        <div
                            style={{
                                display: "flex",
                                gap: "12px",
                                justifyContent:
                                    "center"
                            }}
                        >

                            {/* CANCEL */}

                            <button
                                type="button"
                                onClick={
                                    cancelDelete
                                }
                                style={{
                                    flex: 1,
                                    padding:
                                        "12px 18px",
                                    borderRadius:
                                        "10px",
                                    border:
                                        "1px solid #d1d5db",
                                    background:
                                        "#ffffff",
                                    color:
                                        "#374151",
                                    fontWeight:
                                        "600",
                                    cursor:
                                        "pointer"
                                }}
                            >
                                Cancel
                            </button>


                            {/* DELETE */}

                            <button
                                type="button"
                                onClick={
                                    confirmDeleteCrop
                                }
                                style={{
                                    flex: 1,
                                    padding:
                                        "12px 18px",
                                    borderRadius:
                                        "10px",
                                    border:
                                        "none",
                                    background:
                                        "#dc2626",
                                    color:
                                        "#ffffff",
                                    fontWeight:
                                        "600",
                                    cursor:
                                        "pointer"
                                }}
                            >
                                Delete
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </>

    );

}


export default FarmerDashboard;