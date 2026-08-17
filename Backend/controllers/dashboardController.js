const dashboardModel = require("../models/dashboardModel");

exports.getDashboard = (req, res) => {

    const farmerId = req.user.user_id;

    dashboardModel.getDashboard(
        farmerId,
        (err, result) => {

            if (err) {

                console.error(
                    "Dashboard Error:",
                    err
                );

                return res.status(500).json({
                    success: false,
                    message: err.message
                });
            }

            res.status(200).json({
                success: true,
                data: result
            });

        }
    );
};