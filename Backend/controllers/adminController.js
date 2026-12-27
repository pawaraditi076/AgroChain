const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const adminModel =
    require("../models/adminModel");

// ==========================================
// GET ADMIN DASHBOARD
// GET /api/admin/dashboard
// ==========================================

exports.getDashboard = (req, res) => {

    adminModel.getDashboardStats(

        (err, result) => {

            if (err) {

                console.error(
                    "Admin Dashboard Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch admin dashboard",

                    error:
                        err.message

                });

            }

            const data =
                result[0] || {};

            return res.status(200).json({

                success: true,

                data: {

                    totalFarmers:
                        Number(
                            data.totalFarmers
                        ) || 0,

                    totalBuyers:
                        Number(
                            data.totalBuyers
                        ) || 0,

                    totalCrops:
                        Number(
                            data.totalCrops
                        ) || 0,

                    totalOrders:
                        Number(
                            data.totalOrders
                        ) || 0,

                    platformSales:
                        Number(
                            data.platformSales
                        ) || 0,

                    averageRating:
                        Number(
                            Number(
                                data.averageRating
                            ).toFixed(2)
                        ) || 0

                }

            });

        }

    );

};
// ==========================================
// GET ALL FARMERS
// GET /api/admin/farmers
// ==========================================

exports.getFarmers = (req, res) => {

    adminModel.getFarmers(

        (err, result) => {

            if (err) {

                console.error(
                    "Get Farmers Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch farmers",

                    error:
                        err.message

                });

            }

            return res.status(200).json({

                success: true,

                count: result.length,

                data: result

            });

        }

    );

};
// ==========================================
// GET FARMER BY ID
// GET /api/admin/farmers/:id
// ==========================================

exports.getFarmerById = (req, res) => {

    const farmerId =
        req.params.id;


    if (!farmerId) {

        return res.status(400).json({

            success: false,

            message:
                "Farmer ID is required"

        });

    }


    adminModel.getFarmerById(

        farmerId,

        (err, result) => {

            if (err) {

                console.error(
                    "Get Farmer By ID Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch farmer",

                    error:
                        err.message

                });

            }


            if (!result) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Farmer not found"

                });

            }


            return res.status(200).json({

                success: true,

                data: result

            });

        }

    );

};
// ==========================================
// GET ALL CROP LISTINGS
// ==========================================

exports.getAllCropListings = (
    req,
    res
) => {

    adminModel.getAllCropListings(
        (err, result) => {

            if (err) {

                console.error(
                    "Get All Crop Listings Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch crop listings"

                });

            }


            return res.status(200).json({

                success: true,

                message:
                    "Crop listings fetched successfully",

                data:
                    result

            });

        }
    );

};
// ==========================================
// GET ALL BUYERS
// GET /api/admin/buyers
// ==========================================

exports.getBuyers = (req, res) => {

    adminModel.getBuyers(
        (err, result) => {

            if (err) {

                console.error(
                    "Get Buyers Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch buyers",

                    error:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                count: result.length,

                data: result

            });

        }
    );

};
// ==========================================
// GET BUYER BY ID
// GET /api/admin/buyers/:id
// ==========================================

exports.getBuyerById = (req, res) => {

    const buyerId =
        req.params.id;


    if (!buyerId) {

        return res.status(400).json({

            success: false,

            message:
                "Buyer ID is required"

        });

    }


    adminModel.getBuyerById(

        buyerId,

        (err, result) => {

            if (err) {

                console.error(
                    "Get Buyer By ID Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch buyer",

                    error:
                        err.message

                });

            }


            if (!result) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Buyer not found"

                });

            }


            return res.status(200).json({

                success: true,

                data: result

            });

        }

    );

};
// ==========================================
// GET ADMIN ANALYTICS
// GET /api/admin/analytics
// ==========================================

exports.getAnalytics = (req, res) => {

    adminModel.getAnalytics(

        (err, result) => {

            if (err) {

                console.error(
                    "Admin Analytics Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch analytics",

                    error:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                data: {

                    totalFarmers:
                        Number(
                            result.totalFarmers
                        ) || 0,

                    totalBuyers:
                        Number(
                            result.totalBuyers
                        ) || 0,

                    totalCrops:
                        Number(
                            result.totalCrops
                        ) || 0,

                    totalOrders:
                        Number(
                            result.totalOrders
                        ) || 0,

                    completedOrders:
                        Number(
                            result.completedOrders
                        ) || 0,

                    pendingOrders:
                        Number(
                            result.pendingOrders
                        ) || 0,

                    acceptedOrders:
                        Number(
                            result.acceptedOrders
                        ) || 0,

                    rejectedOrders:
                        Number(
                            result.rejectedOrders
                        ) || 0,

                    cancelledOrders:
                        Number(
                            result.cancelledOrders
                        ) || 0,

                    platformSales:
                        Number(
                            result.platformSales
                        ) || 0,

                    averageRating:
                        Number(
                            result.averageRating
                        ).toFixed(2)

                }

            });

        }

    );

};
// ==========================================
// GET RECENT PLATFORM ACTIVITY
// GET /api/admin/activity
// ==========================================

exports.getRecentActivity = (req, res) => {

    adminModel.getRecentActivity(

        (err, result) => {

            if (err) {

                console.error(
                    "Admin Activity Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch platform activity",

                    error:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                count: result.length,

                data: result

            });

        }

    );

};
// ==========================================
// GOVERNMENT SCHEMES
// ==========================================


// ==========================================
// GET ALL GOVERNMENT SCHEMES
// GET /api/admin/government
// ==========================================

exports.getGovernmentSchemes = (req, res) => {

    adminModel.getGovernmentSchemes(

        (err, result) => {

            if (err) {

                console.error(
                    "Get Government Schemes Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch government schemes",

                    error:
                        err.message

                });

            }


            return res.status(200).json({

                success: true,

                count: result.length,

                data: result

            });

        }

    );

};



// ==========================================
// ADD GOVERNMENT SCHEME
// POST /api/admin/government
// ==========================================

exports.addGovernmentScheme = (req, res) => {

    const {

        scheme_name,

        state_name,

        category,

        application_mode,

        description,

        benefits,

        eligibility,

        required_documents,

        official_link,

        status,

        last_updated

    } = req.body || {};


    // ======================================
    // REQUIRED FIELD VALIDATION
    // ======================================

    if (

        !scheme_name ||

        !state_name ||

        !category ||

        !application_mode

    ) {

        return res.status(400).json({

            success: false,

            message:
                "scheme_name, state_name, category and application_mode are required"

        });

    }


    const schemeData = {

        scheme_name,

        state_name,

        category,

        application_mode,

        description,

        benefits,

        eligibility,

        required_documents,

        official_link,

        status:

            status || "Active",

        last_updated:

            last_updated || null

    };


    // ======================================
    // SAVE SCHEME
    // ======================================

    adminModel.addGovernmentScheme(

        schemeData,

        (err, result) => {

            if (err) {

                console.error(
                    "Add Government Scheme Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to add government scheme",

                    error:
                        err.message

                });

            }


            return res.status(201).json({

                success: true,

                message:
                    "Government scheme added successfully",

                scheme_id:
                    result.insertId

            });

        }

    );

};

// ==========================================
// GET GOVERNMENT SCHEME BY ID
// ==========================================

exports.getGovernmentSchemeById = (
    req,
    res
) => {

    const schemeId = req.params.id;


    if (!schemeId) {

        return res.status(400).json({

            success: false,

            message:
                "Scheme ID is required"

        });

    }


    adminModel.getGovernmentSchemeById(
        schemeId,
        (err, result) => {

            if (err) {

                console.error(
                    "Get Government Scheme By ID Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to fetch government scheme",

                    error:
                        err.message

                });

            }


            if (
                !result ||
                result.length === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Government scheme not found"

                });

            }


            return res.status(200).json({

                success: true,

                data: result[0]

            });

        }
    );

};



// ==========================================
// UPDATE GOVERNMENT SCHEME
// PUT /api/admin/government/:id
// ==========================================

exports.updateGovernmentScheme = (
    req,
    res
) => {

    const schemeId =
        req.params.id;


    const {

        scheme_name,

        state_name,

        category,

        application_mode,

        description,

        benefits,

        eligibility,

        required_documents,

        official_link,

        status,

        last_updated

    } = req.body || {};


    // ======================================
    // ID VALIDATION
    // ======================================

    if (!schemeId) {

        return res.status(400).json({

            success: false,

            message:
                "Scheme ID is required"

        });

    }


    // ======================================
    // REQUIRED FIELD VALIDATION
    // ======================================

    if (

        !scheme_name ||

        !state_name ||

        !category ||

        !application_mode

    ) {

        return res.status(400).json({

            success: false,

            message:
                "scheme_name, state_name, category and application_mode are required"

        });

    }


    const schemeData = {

        scheme_name,

        state_name,

        category,

        application_mode,

        description,

        benefits,

        eligibility,

        required_documents,

        official_link,

        status:

            status || "Active",

        last_updated:

            last_updated || null

    };


    // ======================================
    // UPDATE
    // ======================================

    adminModel.updateGovernmentScheme(

        schemeId,

        schemeData,

        (err, result) => {

            if (err) {

                console.error(
                    "Update Government Scheme Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to update government scheme",

                    error:
                        err.message

                });

            }


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Government scheme not found"

                });

            }


            return res.status(200).json({

                success: true,

                message:
                    "Government scheme updated successfully"

            });

        }

    );

};



// ==========================================
// DELETE GOVERNMENT SCHEME
// DELETE /api/admin/government/:id
// ==========================================

exports.deleteGovernmentScheme = (
    req,
    res
) => {

    const schemeId =
        req.params.id;


    // ======================================
    // ID VALIDATION
    // ======================================

    if (!schemeId) {

        return res.status(400).json({

            success: false,

            message:
                "Scheme ID is required"

        });

    }


    // ======================================
    // DELETE
    // ======================================

    adminModel.deleteGovernmentScheme(

        schemeId,

        (err, result) => {

            if (err) {

                console.error(
                    "Delete Government Scheme Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message:
                        "Failed to delete government scheme",

                    error:
                        err.message

                });

            }


            if (
                result.affectedRows === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Government scheme not found"

                });

            }


            return res.status(200).json({

                success: true,

                message:
                    "Government scheme deleted successfully"

            });

        }

    );

};


// ==========================================
// SCRAPE & SYNC GOVERNMENT SCHEMES VIA SELENIUM
// POST /api/admin/government/scrape
// ==========================================
exports.scrapeGovernmentSchemes = async (req, res) => {
    try {
        const pythonExecutable = [
            path.join(__dirname, "../../AI/venv/Scripts/python.exe"),
            path.join(__dirname, "../../../AI/venv/Scripts/python.exe"),
            path.join(__dirname, "../../AI/venv/bin/python"),
            "python"
        ].find(p => p === "python" || fs.existsSync(p)) || "python";

        const scriptPath = path.join(__dirname, "../scripts/scheme_scraper_selenium.py");

        const pyProcess = spawn(pythonExecutable, [scriptPath]);
        let stdoutData = "";
        let stderrData = "";

        pyProcess.stdout.on("data", (data) => {
            stdoutData += data.toString();
        });

        pyProcess.stderr.on("data", (data) => {
            stderrData += data.toString();
        });

        pyProcess.on("close", async (code) => {
            try {
                let parsedResult;
                try {
                    parsedResult = JSON.parse(stdoutData.trim());
                } catch (e) {
                    console.warn("Selenium scraper stdout not JSON, stdout:", stdoutData);
                }

                const schemes = parsedResult && parsedResult.schemes ? parsedResult.schemes : [];
                if (!schemes || schemes.length === 0) {
                    return res.status(500).json({
                        success: false,
                        message: "Selenium scraper did not return any schemes",
                        stderr: stderrData
                    });
                }

                let syncedCount = 0;
                for (const scheme of schemes) {
                    await new Promise((resolve, reject) => {
                        adminModel.upsertGovernmentScheme(scheme, (err, r) => {
                            if (err) return reject(err);
                            syncedCount++;
                            resolve(r);
                        });
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: `Selenium AI Scraper successfully synchronized ${syncedCount} government schemes.`,
                    count: syncedCount,
                    schemes
                });
            } catch (err) {
                console.error("Scrape sync processing error:", err);
                return res.status(500).json({
                    success: false,
                    message: "Failed to process scraped schemes into database",
                    error: err.message
                });
            }
        });
    } catch (error) {
        console.error("Scrape Government Schemes Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to execute Selenium scraper",
            error: error.message
        });
    }
};
