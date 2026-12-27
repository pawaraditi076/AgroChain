const db = require("../config/db");

exports.saveRecommendation = (data, callback) => {
    const sql = `
        INSERT INTO crop_recommendations (
            user_id, state, district, season, land_area, soil_type,
            nitrogen, phosphorus, potassium, ph, soil_moisture,
            temperature, humidity, rainfall, recommended_crops,
            model_version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        data.user_id,
        data.state,
        data.district,
        data.season,
        data.land_area,
        data.soil_type,
        data.nitrogen,
        data.phosphorus,
        data.potassium,
        data.ph,
        data.soil_moisture,
        data.temperature,
        data.humidity,
        data.rainfall,
        JSON.stringify(data.recommendations),
        data.model_version || "SF24-RF-v1"
    ], callback);
};

exports.getHistory = (userId, callback) => {
    db.query(
        `SELECT * FROM crop_recommendations
         WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
        [userId],
        callback
    );
};