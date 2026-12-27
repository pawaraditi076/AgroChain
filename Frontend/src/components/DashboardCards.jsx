import {FaBoxOpen,FaRupeeSign, FaUsers, FaStar} from "react-icons/fa";

import "../styles/dashboardCards.css";


function DashboardCards({ dashboard }) {

    return (

        <div className="dashboard-cards">

            {/* Active Listings */}

            <div className="dashboard-card">

                <div className="dashboard-card-icon green">
                    <FaBoxOpen />
                </div>

                <div>
                    <h2>
                        {dashboard.activeListings}
                    </h2>

                    <p>
                        Active Listings
                    </p>
                </div>

            </div>


            {/* Total Sales */}

            <div className="dashboard-card">

                <div className="dashboard-card-icon yellow">
                    <FaRupeeSign />
                </div>

                <div>
                    <h2>
                        ₹{Number(
                            dashboard.totalSales
                        ).toLocaleString("en-IN")}
                    </h2>

                    <p>
                        Total Sales
                    </p>
                </div>

            </div>


            {/* Buyer Inquiries */}

            <div className="dashboard-card">

                <div className="dashboard-card-icon blue">
                    <FaUsers />
                </div>

                <div>
                    <h2>
                        {dashboard.buyerInquiries}
                    </h2>

                    <p>
                        Buyer Inquiries
                    </p>
                </div>

            </div>


            {/* Rating */}

            <div className="dashboard-card">

                <div className="dashboard-card-icon purple">
                    <FaStar />
                </div>

                <div>
                    <h2>
                        {Number(dashboard.rating || 0).toFixed(2)} ★
                    </h2>

                    <p>
                        Average Rating
                    </p>
                </div>

            </div>

        </div>

    );
}

export default DashboardCards;