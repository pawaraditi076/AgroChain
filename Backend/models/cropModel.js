const db = require("../config/db");


// ==========================================
// ADD CROP
// ==========================================

exports.addCrop = (cropData, callback) => {

    const sql = `
        INSERT INTO crops
        (
            farmer_id,
            crop_name,
            category,
            quantity,
            unit,
            price,
            description,
            image
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;


    const values = [

        cropData.farmer_id,

        cropData.crop_name,

        cropData.category,

        cropData.quantity,

        cropData.unit,

        cropData.price,

        cropData.description,

        cropData.image

    ];


    db.query(
        sql,
        values,
        callback
    );

};



// ==========================================
// GET ALL CROPS OF FARMER
// ==========================================

exports.getAllCrops = (
    farmerId,
    callback
) => {

    const sql = `
        SELECT
            crop_id,
            farmer_id,
            crop_name,
            category,
            quantity,
            unit,
            price,
            description,
            image,
            status,
            created_at,
            updated_at
        FROM crops
        WHERE farmer_id = ?
        ORDER BY created_at DESC
    `;


    db.query(
        sql,
        [farmerId],
        callback
    );

};



// ==========================================
// GET CROP BY ID
// ==========================================

exports.getCropById = (
    cropId,
    farmerId,
    callback
) => {

    const sql = `
        SELECT
            crop_id,
            farmer_id,
            crop_name,
            category,
            quantity,
            unit,
            price,
            description,
            image,
            status,
            created_at,
            updated_at
        FROM crops
        WHERE crop_id = ?
        AND farmer_id = ?
    `;


    db.query(
        sql,
        [
            cropId,
            farmerId
        ],
        callback
    );

};



// ==========================================
// UPDATE CROP
// ==========================================

exports.updateCrop = (
    cropId,
    farmerId,
    cropData,
    callback
) => {

    const sql = `
        UPDATE crops
        SET
            crop_name = ?,
            category = ?,
            quantity = ?,
            unit = ?,
            price = ?,
            description = ?,
            image = ?
        WHERE crop_id = ?
        AND farmer_id = ?
    `;


    const values = [

        cropData.crop_name,

        cropData.category,

        cropData.quantity,

        cropData.unit,

        cropData.price,

        cropData.description,

        cropData.image,

        cropId,

        farmerId

    ];


    db.query(
        sql,
        values,
        callback
    );

};



// ==========================================
// DELETE CROP
// ==========================================

exports.deleteCrop = (
    cropId,
    farmerId,
    callback
) => {

    const sql = `
        DELETE FROM crops
        WHERE crop_id = ?
        AND farmer_id = ?
    `;


    db.query(
        sql,
        [
            cropId,
            farmerId
        ],
        callback
    );

};