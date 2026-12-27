const db = require("../config/db");

// Register a new user
const registerUser = (userData, callback) => {
    const sql = `
        INSERT INTO users
        (full_name, email, password, phone, upi_id, address, village, role, email_verified)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        userData.full_name,
        userData.email || null,
        userData.password,
        userData.phone || null,
        userData.upi_id || null,
        userData.address || null,
        userData.village || null,
        userData.role || "farmer",
        userData.email_verified ? 1 : 0
    ];

    db.query(sql, values, callback);
};

// Mark user email as verified (used for Google OAuth sign-in)
const markEmailVerified = (userId, callback) => {
    const sql = `
        UPDATE users
        SET email_verified = 1
        WHERE user_id = ?
    `;

    db.query(sql, [userId], callback);
};

// Find user by email or phone
const findUserByEmail = (identifier, callback) => {
    const value = String(identifier || "").trim();
    const isEmail = value.includes("@");

    const sql = isEmail
        ? "SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1"
        : "SELECT * FROM users WHERE phone = ? LIMIT 1";

    db.query(sql, [isEmail ? value.toLowerCase() : value], callback);
};

// Find user using the selected recovery method
const findUserByIdentifier = (identifier, method, callback) => {
    const value = String(identifier || "").trim();

    if (method === "email") {
        const sql = `
            SELECT user_id, full_name, email, phone, password, role
            FROM users
            WHERE LOWER(email) = LOWER(?)
            LIMIT 1
        `;

        return db.query(sql, [value.toLowerCase()], callback);
    }

    if (method === "mobile") {
        const phone = value.replace(/[\s()-]/g, "");

        const sql = `
            SELECT user_id, full_name, email, phone, password, role
            FROM users
            WHERE phone = ?
            LIMIT 1
        `;

        return db.query(sql, [phone], callback);
    }

    return callback(new Error("Invalid recovery method."));
};

// Update password using the user's ID
const resetPassword = (userId, hashedPassword, callback) => {
    const sql = `
        UPDATE users
        SET password = ?
        WHERE user_id = ?
    `;

    db.query(sql, [hashedPassword, userId], callback);
};

// Save a hashed OTP and its expiry time
const saveResetOTP = (userId, otpHash, expiresAt, callback) => {
    const sql = `
        INSERT INTO password_reset_otps
        (user_id, otp_hash, expires_at, attempts, verified_at)
        VALUES (?, ?, ?, 0, NULL)
    `;

    db.query(sql, [userId, otpHash, expiresAt], callback);
};

// Find the newest OTP for a user
const findLatestResetOTP = (userId, callback) => {
    const sql = `
        SELECT *
        FROM password_reset_otps
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 1
    `;

    db.query(sql, [userId], callback);
};

// Increment failed OTP attempts
const incrementResetOTPAttempts = (otpId, callback) => {
    const sql = `
        UPDATE password_reset_otps
        SET attempts = attempts + 1
        WHERE id = ?
    `;

    db.query(sql, [otpId], callback);
};

// Mark OTP as verified
const markResetOTPVerified = (otpId, callback) => {
    const sql = `
        UPDATE password_reset_otps
        SET verified_at = NOW()
        WHERE id = ?
    `;

    db.query(sql, [otpId], callback);
};

// Find user by user_id
const findUserById = (userId, callback) => {
    const sql = `
        SELECT user_id, full_name, email, phone, upi_id, role, address, village, email_verified, created_at
        FROM users
        WHERE user_id = ?
        LIMIT 1
    `;
    db.query(sql, [userId], callback);
};

// Delete OTP records for a user
const deleteResetOTPs = (userId, callback) => {
    const sql = `
        DELETE FROM password_reset_otps
        WHERE user_id = ?
    `;

    db.query(sql, [userId], callback);
};

// Save a hashed password reset token and its expiry time
const saveResetToken = (userId, tokenHash, expiresAt, callback) => {
    const sql = `
        INSERT INTO password_reset_tokens
        (user_id, token_hash, expires_at, used_at)
        VALUES (?, ?, ?, NULL)
    `;

    db.query(sql, [userId, tokenHash, expiresAt], callback);
};

// Find a password reset token record by its SHA-256 hash
const findResetTokenByHash = (tokenHash, callback) => {
    const sql = `
        SELECT
            prt.id,
            prt.user_id,
            prt.token_hash,
            prt.expires_at,
            prt.used_at,
            prt.created_at,
            u.email,
            u.full_name
        FROM password_reset_tokens prt
        INNER JOIN users u ON prt.user_id = u.user_id
        WHERE prt.token_hash = ?
        LIMIT 1
    `;

    db.query(sql, [tokenHash], callback);
};

// Mark a password reset token as used
const markResetTokenUsed = (tokenId, callback) => {
    const sql = `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE id = ?
    `;

    db.query(sql, [tokenId], callback);
};

// Invalidate all unused password reset tokens for a user
const invalidateUserResetTokens = (userId, callback) => {
    const sql = `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = ? AND used_at IS NULL
    `;

    db.query(sql, [userId], callback);
};

module.exports = {
    registerUser,
    findUserByEmail,
    findUserById,
    findUserByIdentifier,
    markEmailVerified,
    resetPassword,
    saveResetOTP,
    findLatestResetOTP,
    incrementResetOTPAttempts,
    markResetOTPVerified,
    deleteResetOTPs,
    saveResetToken,
    findResetTokenByHash,
    markResetTokenUsed,
    invalidateUserResetTokens
};