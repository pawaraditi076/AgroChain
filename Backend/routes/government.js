const express = require("express");

const router =
    express.Router();


const governmentController =
    require("../controllers/governmentController");


// ==========================================
// GET ALL GOVERNMENT SCHEMES
// ==========================================

router.get(
    "/",
    governmentController.getAllSchemes
);


// ==========================================
// GET GOVERNMENT SCHEME BY ID
// ==========================================

router.get(
    "/:id",
    governmentController.getSchemeById
);


module.exports = router;