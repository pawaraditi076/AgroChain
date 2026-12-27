const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validateRegistration } = require("../utils/userValidation");

// REGISTER USER
exports.register = async (req, res) => {
    try {
        const validationError = validateRegistration(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError,
            });
        }

        const {
            full_name,
            email,
            password,
            phone,
            address,
            village,
            role,
        } = req.body;

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.replace(/[\s-]/g, "");

        const sql = `
            INSERT INTO users
            (full_name, email, password, phone, address, village, role)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const hashedPassword = await bcrypt.hash(password, 10);

        const values = [
            full_name.trim(),
            normalizedEmail,
            hashedPassword,
            normalizedPhone,
            address.trim(),
            role === "farmer" ? village.trim() : null,
            role,
        ];

        db.query(sql, values, (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        success: false,
                        message: "Email or another unique field is already registered.",
                    });
                }

                console.error("Register DB Error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Unable to register user. Please try again.",
                });
            }

            return res.status(201).json({
                success: true,
                message: "User Registered Successfully",
                user_id: result.insertId,
            });
        });
    } catch (error) {
        console.error("Register Exception:", error);

        return res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
};