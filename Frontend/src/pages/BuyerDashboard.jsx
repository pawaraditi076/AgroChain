import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import API from "../services/api";

import "../styles/buyerDashboard.css";


function BuyerDashboard() {

    const storedUser = localStorage.getItem("user");

    const buyer = storedUser
        ? JSON.parse(storedUser)
        : null;


    const [crops, setCrops] = useState([]);

    const [search, setSearch] = useState("");

    const [category, setCategory] = useState("all");

    const [sortBy, setSortBy] = useState("none");

    const [loading, setLoading] = useState(true);


    // ==========================================
    // FETCH ACTIVE CROPS
    // ==========================================

    const fetchCrops = async () => {

        try {

            const token =
                localStorage.getItem("token");


            const response = await API.get(
                "/marketplace/crops",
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
                "Marketplace Error:",
                error.response?.data ||
                error.message
            );

        }

        finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchCrops();

    }, []);


    // ==========================================
    // FILTER CROPS
    // ==========================================

    let filteredCrops = crops.filter((crop) => {

        const searchText =
            search.toLowerCase();


        const matchesSearch =

            crop.crop_name
                ?.toLowerCase()
                .includes(searchText)

            ||

            crop.farmer_name
                ?.toLowerCase()
                .includes(searchText);


        const matchesCategory =

            category === "all" ||

            crop.category === category;


        return (
            matchesSearch &&
            matchesCategory
        );

    });


    // ==========================================
    // SORT
    // ==========================================

    if (sortBy === "price-low") {

        filteredCrops.sort(
            (a, b) =>
                Number(a.price) -
                Number(b.price)
        );

    }


    if (sortBy === "price-high") {

        filteredCrops.sort(
            (a, b) =>
                Number(b.price) -
                Number(a.price)
        );

    }


    if (sortBy === "rating") {

        filteredCrops.sort(
            (a, b) =>
                Number(b.farmer_rating || 0) -
                Number(a.farmer_rating || 0)
        );

    }


    if (sortBy === "date") {

        filteredCrops.sort(
            (a, b) =>
                new Date(b.created_at) -
                new Date(a.created_at)
        );

    }


    // ==========================================
    // CATEGORIES
    // ==========================================

    const categories = [
        ...new Set(
            crops
                .map(crop => crop.category)
                .filter(Boolean)
        )
    ];


    // ==========================================
    // BUY BUTTON
    // ==========================================

    const handleBuy = (crop) => {

        alert(
            `You selected ${crop.crop_name}. Order functionality will be connected next.`
        );

    };


    return (

        <>

            <Navbar />


            <main className="buyer-dashboard">


                {/* =================================
                    WELCOME
                ================================= */}

                <section className="buyer-welcome">

                    <div>

                        <p className="buyer-label">
                            🛒 BUYER DASHBOARD
                        </p>

                        <h1>
                            Welcome,{" "}
                            {buyer?.full_name ||
                                "Buyer"}!
                        </h1>

                        <p>
                            Find fresh crops directly
                            from farmers.
                        </p>

                    </div>

                </section>


                {/* =================================
                    SEARCH & FILTER
                ================================= */}

                <section className="marketplace-tools">

                    <div className="search-box">

                        <span>
                            🔍
                        </span>

                        <input
                            type="text"
                            placeholder="Search crop or farmer..."
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                        />

                    </div>


                    <div className="filter-box">

                        <select
                            value={category}
                            onChange={(e) =>
                                setCategory(
                                    e.target.value
                                )
                            }
                        >

                            <option value="all">
                                All Categories
                            </option>

                            {categories.map(
                                (item) => (

                                    <option
                                        key={item}
                                        value={item}
                                    >
                                        {item}
                                    </option>

                                )
                            )}

                        </select>


                        <select
                            value={sortBy}
                            onChange={(e) =>
                                setSortBy(
                                    e.target.value
                                )
                            }
                        >

                            <option value="none">
                                Sort By
                            </option>

                            <option value="date">
                                Newest
                            </option>

                            <option value="rating">
                                Highest Rating
                            </option>

                            <option value="price-low">
                                Price: Low to High
                            </option>

                            <option value="price-high">
                                Price: High to Low
                            </option>

                        </select>

                    </div>

                </section>


                {/* =================================
                    AVAILABLE CROPS
                ================================= */}

                <section className="available-section">

                    <div className="section-title-row">

                        <div>

                            <p className="section-label">
                                MARKETPLACE
                            </p>

                            <h2>
                                Fresh Crops Available
                            </h2>

                        </div>


                        <span className="crop-count">

                            {filteredCrops.length}
                            {" "}
                            crops available

                        </span>

                    </div>


                    {loading ? (

                        <div className="buyer-message">
                            Loading crops...
                        </div>

                    ) : filteredCrops.length === 0 ? (

                        <div className="buyer-message">

                            <div>
                                🌱
                            </div>

                            <h3>
                                No crops found
                            </h3>

                            <p>
                                Try another crop,
                                farmer or category.
                            </p>

                        </div>

                    ) : (

                        <div className="buyer-crop-grid">

                            {filteredCrops.map(
                                (crop) => (

                                    <div
                                        className="buyer-crop-card"
                                        key={crop.crop_id}
                                    >


                                        {/* IMAGE */}

                                        <div className="buyer-crop-image">

                                            {crop.image ? (

                                                <img
                                                    src={
                                                        crop.image
                                                    }
                                                    alt={
                                                        crop.crop_name
                                                    }
                                                />

                                            ) : (

                                                <span>
                                                    🌱
                                                </span>

                                            )}

                                        </div>


                                        {/* CONTENT */}

                                        <div className="buyer-crop-content">


                                            <div className="crop-name-row">

                                                <h3>
                                                    {
                                                        crop.crop_name
                                                    }
                                                </h3>

                                                <span>
                                                    {
                                                        crop.category
                                                    }
                                                </span>

                                            </div>


                                            <p className="farmer-name">

                                                👨‍🌾{" "}
                                                {
                                                    crop.farmer_name ||
                                                    "Farmer"
                                                }

                                            </p>


                                            <div className="farmer-rating">

                                                ⭐{" "}

                                                {
                                                    crop.farmer_rating ||
                                                    "New"
                                                }

                                            </div>


                                            <div className="buyer-crop-details">

                                                <div>

                                                    <small>
                                                        Available
                                                    </small>

                                                    <strong>
                                                        {
                                                            crop.quantity
                                                        }{" "}
                                                        {
                                                            crop.unit
                                                        }
                                                    </strong>

                                                </div>


                                                <div>

                                                    <small>
                                                        Price
                                                    </small>

                                                    <strong className="crop-price">

                                                        ₹
                                                        {
                                                            crop.price
                                                        }

                                                        <span>
                                                            /
                                                            {
                                                                crop.unit
                                                            }
                                                        </span>

                                                    </strong>

                                                </div>

                                            </div>


                                            <button
                                                className="buy-now-btn"
                                                onClick={() =>
                                                    handleBuy(
                                                        crop
                                                    )
                                                }
                                            >
                                                🛒 Buy Now
                                            </button>

                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    )}

                </section>


                {/* =================================
                    ORDER HISTORY
                ================================= */}

                <section className="order-history">

                    <div className="section-title-row">

                        <div>

                            <p className="section-label">
                                YOUR ACTIVITY
                            </p>

                            <h2>
                                Order History
                            </h2>

                        </div>

                    </div>


                    <div className="empty-orders">

                        <div className="order-icon">
                            🛍️
                        </div>

                        <h3>
                            No orders yet
                        </h3>

                        <p>
                            Your purchases will
                            appear here.
                        </p>

                    </div>

                </section>

            </main>

        </>

    );

}


export default BuyerDashboard;