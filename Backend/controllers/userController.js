const userModel = require("../models/userModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.registerUser = async (req, res) => {

    try {

        const {
            full_name,
            email,
            password,
            phone,
            address,
            village,
            role
        } = req.body;


        // Check required fields

        if (!full_name || !email || !password || !role) {

            return res.status(400).json({

                success: false,

                message: "Full name, email, password and role are required"

            });

        }


        // Check role

        if (!["farmer", "buyer", "admin"].includes(role)) {

            return res.status(400).json({

                success: false,

                message: "Invalid role"

            });

        }


        // Hash password

        const hashedPassword = await bcrypt.hash(
            password,
            10
        );


        const user = {

            full_name,

            email,

            password: hashedPassword,

            phone,

            address,

            village,

            role

        };


        userModel.registerUser(
            user,
            (err, result) => {

                if (err) {

                    if (err.code === "ER_DUP_ENTRY") {

                        return res.status(409).json({

                            success: false,

                            message: "Email already registered"

                        });

                    }


                    return res.status(500).json({

                        success: false,

                        message: err.message

                    });

                }


                res.status(201).json({

                    success: true,

                    message: "User Registered Successfully",

                    user_id: result.insertId

                });

            }
        );

    }

    catch (error) {

        res.status(500).json({

            success: false,

            message: error.message

        });

    }

};
// Login User
exports.loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        // Check fields

        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });

        }

        // Find user

        userModel.findUserByEmail(
            email,
            async (err, result) => {

                if (err) {

                    return res.status(500).json({
                        success: false,
                        message: err.message
                    });

                }

                // User not found

                if (result.length === 0) {

                    return res.status(404).json({
                        success: false,
                        message: "User not found"
                    });

                }

                const user = result[0];

                // Check password

                const match = await bcrypt.compare(
                    password,
                    user.password
                );

                if (!match) {

                    return res.status(401).json({
                        success: false,
                        message: "Invalid password"
                    });

                }

                // Create JWT

                const token = jwt.sign(

                    {
                        user_id: user.user_id,
                        email: user.email,
                        role: user.role
                    },

                    process.env.JWT_SECRET,

                    {
                        expiresIn: "1d"
                    }

                );

                // Don't send password

                delete user.password;

                // Send response

                res.json({

                    success: true,

                    message: "Login Successful",

                    token: token,

                    user: user

                });

            }
        );

    }

    catch (error) {

        res.status(500).json({

            success: false,

            message: error.message

        });

    }

};
// Reset Password

exports.resetPassword = async (req, res) => {

    try {

        const {
            email,
            newPassword,
            confirmPassword
        } = req.body;


        // Check fields

        if (!email || !newPassword || !confirmPassword) {

            return res.status(400).json({

                success: false,

                message: "All fields are required"

            });

        }


        // Check passwords

        if (newPassword !== confirmPassword) {

            return res.status(400).json({

                success: false,

                message: "Passwords do not match"

            });

        }


        // Check password length

        if (newPassword.length < 6) {

            return res.status(400).json({

                success: false,

                message: "Password must be at least 6 characters"

            });

        }


        // Check email

        userModel.findUserByEmail(
            email,
            async (err, result) => {

                if (err) {

                    return res.status(500).json({

                        success: false,

                        message: err.message

                    });

                }


                if (result.length === 0) {

                    return res.status(404).json({

                        success: false,

                        message: "Email not registered"

                    });

                }


                // Hash new password

                const hashedPassword =
                    await bcrypt.hash(newPassword, 10);


                // Update password

                userModel.resetPassword(

                    email,

                    hashedPassword,

                    (err, result) => {

                        if (err) {

                            return res.status(500).json({

                                success: false,

                                message: err.message

                            });

                        }


                        res.json({

                            success: true,

                            message: "Password Reset Successfully"

                        });

                    }

                );

            }
        );

    }

    catch (error) {

        res.status(500).json({

            success: false,

            message: error.message

        });

    }

};