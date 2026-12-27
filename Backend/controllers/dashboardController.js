const dashboardModel =
    require("../models/dashboardModel");


// ==========================================
// GET FARMER DASHBOARD
// ==========================================

exports.getFarmerDashboard = (req, res) => {

    const farmerId =
        req.user.user_id;


    dashboardModel.getFarmerDashboard(

        farmerId,

        (err, result) => {

            if (err) {

                console.error(
                    "Farmer Dashboard Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to load farmer dashboard"

                });

            }


            res.status(200).json({

                success: true,

                data: {

                    activeListings:
                        Number(
                            result.activeListings
                        ) || 0,

                    totalSales:
                        Number(
                            result.totalSales
                        ) || 0,

                    buyerInquiries:
                        Number(
                            result.buyerInquiries
                        ) || 0,

                    rating:
                        Number(
                            result.rating
                        ) || 0

                }

            });

        }

    );

};