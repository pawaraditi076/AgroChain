import { useEffect, useState } from "react";

import Navbar from "../components/Navbar";
import DashboardCards from "../components/DashboardCards";
import CropCard from "../components/CropCard";
import AddCropModal from "../components/AddCropModal";
import EditCropModal from "../components/EditCropModal";

import API from "../services/api";

import "../styles/farmerDashboard.css";


function FarmerDashboard() {

    const storedUser =
        localStorage.getItem("user");

    const farmer = storedUser
        ? JSON.parse(storedUser)
        : null;


    const [dashboard, setDashboard] = useState({

        activeListings: 0,
        totalSales: 0,
        buyerInquiries: 0,
        rating: 0

    });


    const [crops, setCrops] = useState([]);

    const [showAddModal, setShowAddModal] =
        useState(false);

    const [showEditModal, setShowEditModal] =
        useState(false);

    const [selectedCrop, setSelectedCrop] =
        useState(null);


    // =====================================
    // GET TOKEN
    // =====================================

    const getToken = () => {

        return localStorage.getItem("token");

    };


    // =====================================
    // FETCH DASHBOARD
    // =====================================

    const fetchDashboard = async () => {

        try {

            const token = getToken();

            const response = await API.get(
                "/dashboard",
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            setDashboard(
                response.data.data
            );

        }

        catch (error) {

            console.error(
                "Dashboard Error:",
                error.response?.data ||
                error.message
            );

        }

    };


    // =====================================
    // FETCH CROPS
    // =====================================

    const fetchCrops = async () => {

        try {

            const token = getToken();

            const response = await API.get(
                "/crops",
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            setCrops(
                response.data.data || []
            );

        }

        catch (error) {

            console.error(
                "Crop Fetch Error:",
                error.response?.data ||
                error.message
            );

        }

    };


    // =====================================
    // INITIAL LOAD
    // =====================================

    useEffect(() => {

        fetchDashboard();

        fetchCrops();

    }, []);


    // =====================================
    // ADD CROP
    // =====================================

    const addCrop = async (cropData) => {

        try {

            const token = getToken();


            await API.post(
                "/crops",
                cropData,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            setShowAddModal(false);


            await fetchCrops();

            await fetchDashboard();


        }

        catch (error) {

            console.error(
                "Add Crop Error:",
                error.response?.data ||
                error.message
            );


            alert(
                error.response?.data?.message ||
                "Failed to add crop"
            );

        }

    };


    // =====================================
    // OPEN EDIT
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

            const token = getToken();


            await API.put(
                `/crops/${updatedCrop.crop_id}`,
                updatedCrop,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            setShowEditModal(false);

            setSelectedCrop(null);


            await fetchCrops();

            await fetchDashboard();


        }

        catch (error) {

            console.error(
                "Update Crop Error:",
                error.response?.data ||
                error.message
            );


            alert(
                error.response?.data?.message ||
                "Failed to update crop"
            );

        }

    };


    // =====================================
    // DELETE CROP
    // =====================================

    const deleteCrop = async (cropId) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this crop?"
            );


        if (!confirmed) {
            return;
        }


        try {

            const token = getToken();


            await API.delete(
                `/crops/${cropId}`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            await fetchCrops();

            await fetchDashboard();


        }

        catch (error) {

            console.error(
                "Delete Crop Error:",
                error.response?.data ||
                error.message
            );


            alert(
                error.response?.data?.message ||
                "Failed to delete crop"
            );

        }

    };


    return (

        <>

            <Navbar />


            <main className="farmer-dashboard">


                <section className="farmer-header">

                    <div>

                        <p className="farmer-label">
                            🌱 FARMER DASHBOARD
                        </p>


                        <h1>
                            Welcome,{" "}
                            {farmer?.full_name ||
                                "Farmer"}!
                        </h1>


                        <p className="farmer-subtitle">
                            Manage your crop listings
                            and track your farming activity.
                        </p>

                    </div>

                </section>


                <DashboardCards
                    dashboard={dashboard}
                />


                <section className="crop-listing-section">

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


                        <button
                            className="add-crop-outline"
                            onClick={() =>
                                setShowAddModal(true)
                            }
                        >
                            + Add Crop
                        </button>

                    </div>


                    {crops.length === 0 ? (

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
                                className="add-crop-btn"
                                onClick={() =>
                                    setShowAddModal(true)
                                }
                            >
                                + Add Your First Crop
                            </button>

                        </div>

                    ) : (

                        <div className="crop-grid">

                            {crops.map((crop) => (

                                <CropCard
                                    key={crop.crop_id}
                                    crop={crop}
                                    onEdit={openEditModal}
                                    onDelete={deleteCrop}
                                />

                            ))}

                        </div>

                    )}

                </section>

            </main>


            {showAddModal && (

                <AddCropModal
                    closeModal={() =>
                        setShowAddModal(false)
                    }
                    addCrop={addCrop}
                />

            )}


            {showEditModal &&
                selectedCrop && (

                    <EditCropModal
                        crop={selectedCrop}
                        closeModal={() => {

                            setShowEditModal(false);

                            setSelectedCrop(null);

                        }}
                        updateCrop={updateCrop}
                    />

                )}

        </>

    );

}


export default FarmerDashboard;