import Navbar from "../components/Navbar";

import "../styles/dashboard.css";

function AdminDashboard() {

    const user = JSON.parse(localStorage.getItem("user"));

    const handleLogout = () => {

        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("farmer");

        window.location.href = "/";
    };

    return (
        <>
            <Navbar />

            <main className="dashboard-page">

                {/* HEADER */}

                <div className="dashboard-header">

                    <div>

                        <p className="dashboard-title">
                            👤 ADMIN DASHBOARD
                        </p>

                        <h1>
                            Welcome, {user?.full_name || "Admin"}!
                        </h1>

                        <p className="subtitle">
                            Manage and monitor the SmartFarm platform
                        </p>

                    </div>

                    <button
                        className="logout-btn"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>

                </div>


                {/* PLATFORM STATISTICS */}

                <div className="dashboard-cards">

                    <div className="dashboard-card">

                        <div className="card-icon green">
                            🌱
                        </div>

                        <h2>125</h2>

                        <p>Total Farmers</p>

                    </div>


                    <div className="dashboard-card">

                        <div className="card-icon blue">
                            🛒
                        </div>

                        <h2>86</h2>

                        <p>Total Buyers</p>

                    </div>


                    <div className="dashboard-card">

                        <div className="card-icon yellow">
                            🌾
                        </div>

                        <h2>342</h2>

                        <p>Total Crop Listings</p>

                    </div>


                    <div className="dashboard-card">

                        <div className="card-icon purple">
                            📊
                        </div>

                        <h2>₹8.5L</h2>

                        <p>Platform Sales</p>

                    </div>

                </div>


                {/* PLATFORM MANAGEMENT */}

                <section className="dashboard-section">

                    <h2>
                        Platform Management
                    </h2>

                    <div className="admin-actions">

                        <div className="admin-action-card">

                            <span>👨‍🌾</span>

                            <h3>
                                Farmer Management
                            </h3>

                            <p>
                                View and manage registered farmers.
                            </p>

                            <button>
                                View Farmers
                            </button>

                        </div>


                        <div className="admin-action-card">

                            <span>🛒</span>

                            <h3>
                                Buyer Management
                            </h3>

                            <p>
                                View and manage registered buyers.
                            </p>

                            <button>
                                View Buyers
                            </button>

                        </div>


                        <div className="admin-action-card">

                            <span>📈</span>

                            <h3>
                                Platform Analytics
                            </h3>

                            <p>
                                View users, crops and platform performance.
                            </p>

                            <button>
                                View Analytics
                            </button>

                        </div>


                        <div className="admin-action-card">

                            <span>🏛️</span>

                            <h3>
                                Government Services
                            </h3>

                            <p>
                                Manage government schemes and information.
                            </p>

                            <button>
                                Manage Services
                            </button>

                        </div>

                    </div>

                </section>


                {/* RECENT ACTIVITY */}

                <section className="dashboard-section">

                    <h2>
                        Recent Platform Activity
                    </h2>

                    <div className="empty-dashboard">

                        <span>📊</span>

                        <p>
                            Platform activity will appear here.
                        </p>

                    </div>

                </section>

            </main>
        </>
    );
}

export default AdminDashboard;