const db = require("../config/db");

exports.registerUser = (user, callback) => {

    const sql = `
        INSERT INTO users
        (full_name, email, password, phone, address, village, role)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            user.full_name,
            user.email,
            user.password,
            user.phone,
            user.address,
            user.village,
            user.role
        ],
        callback
    );
};
exports.findUserByEmail = (email, callback) => {

    const sql = `
        SELECT *
        FROM users
        WHERE email = ?
    `;

    db.query(
        sql,
        [email],
        callback
    );
};
// Reset Password

exports.resetPassword = (email, password, callback) => {

    const sql = `
        UPDATE users
        SET password = ?
        WHERE email = ?
    `;

    db.query(
        sql,
        [password, email],
        callback
    );
};