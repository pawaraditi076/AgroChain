const db = require("../config/db");


// ==========================================
// GET SAVED ADDRESS
// ==========================================

exports.getAddress = (buyerId, callback) => {

    const sql = `
        SELECT
            address_id,
            buyer_id,
            delivery_name,
            delivery_phone,
            delivery_address,
            delivery_village,
            delivery_taluka,
            delivery_district,
            delivery_state,
            delivery_pincode,
            delivery_instructions,
            created_at,
            updated_at

        FROM buyer_addresses

        WHERE buyer_id = ?

        LIMIT 1
    `;


    db.query(
        sql,
        [buyerId],
        callback
    );

};


// ==========================================
// CREATE / SAVE ADDRESS
// ==========================================

exports.createAddress = (
    buyerId,
    addressData,
    callback
) => {

    const {

        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode,
        delivery_instructions

    } = addressData;


    const sql = `
        INSERT INTO buyer_addresses
        (
            buyer_id,
            delivery_name,
            delivery_phone,
            delivery_address,
            delivery_village,
            delivery_taluka,
            delivery_district,
            delivery_state,
            delivery_pincode,
            delivery_instructions
        )

        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;


    db.query(
        sql,

        [
            buyerId,
            delivery_name,
            delivery_phone,
            delivery_address,
            delivery_village,
            delivery_taluka,
            delivery_district,
            delivery_state,
            delivery_pincode,
            delivery_instructions || null
        ],

        callback
    );

};


// ==========================================
// UPDATE SAVED ADDRESS
// ==========================================

exports.updateAddress = (
    buyerId,
    addressData,
    callback
) => {

    const {

        delivery_name,
        delivery_phone,
        delivery_address,
        delivery_village,
        delivery_taluka,
        delivery_district,
        delivery_state,
        delivery_pincode,
        delivery_instructions

    } = addressData;


    const sql = `
        UPDATE buyer_addresses

        SET

            delivery_name = ?,
            delivery_phone = ?,
            delivery_address = ?,
            delivery_village = ?,
            delivery_taluka = ?,
            delivery_district = ?,
            delivery_state = ?,
            delivery_pincode = ?,
            delivery_instructions = ?

        WHERE buyer_id = ?
    `;


    db.query(
        sql,

        [
            delivery_name,
            delivery_phone,
            delivery_address,
            delivery_village,
            delivery_taluka,
            delivery_district,
            delivery_state,
            delivery_pincode,
            delivery_instructions || null,
            buyerId
        ],

        callback
    );

};