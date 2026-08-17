const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


// ==========================================
// REGISTER USER
// ==========================================

exports.register = async (req, res) => {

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


        // Validation

        if (
            !full_name ||
            !email ||
            !password
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Full name, email and password are required"

            });

        }


        // Check existing email

        const checkSql = `
            SELECT user_id
            FROM users
            WHERE email = ?
        `;


        db.query(
            checkSql,
            [email],
            async (err, result) => {

                if (err) {

                    console.error(
                        "Check User Error:",
                        err
                    );

                    return res.status(500).json({

                        success: false,

                        message: err.message

                    });

                }


                if (result.length > 0) {

                    return res.status(409).json({

                        success: false,

                        message:
                            "Email already registered"

                    });

                }


                // Hash password

                const hashedPassword =
                    await bcrypt.hash(password, 10);


                // Default role

                const userRole =
                    role || "farmer";


                // Insert user

                const sql = `
                    INSERT INTO users
                    (
                        full_name,
                        email,
                        password,
                        phone,
                        address,
                        village,
                        role
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `;


                const values = [

                    full_name,

                    email,

                    hashedPassword,

                    phone || null,

                    address || null,

                    village || null,

                    userRole

                ];


                db.query(
                    sql,
                    values,
                    (err, result) => {

                        if (err) {

                            console.error(
                                "Register Error:",
                                err
                            );

                            return res.status(500).json({

                                success: false,

                                message: err.message

                            });

                        }


                        res.status(201).json({

                            success: true,

                            message:
                                "User Registered Successfully",

                            user_id:
                                result.insertId

                        });

                    }
                );

            }
        );

    }

    catch (error) {

        console.error(
            "Register Exception:",
            error
        );

        res.status(500).json({

            success: false,

            message: "Server Error"

        });

    }

};



// ==========================================
// LOGIN USER
// ==========================================

exports.login = (req, res) => {

    const {
        email,
        password
    } = req.body;


    // Validation

    if (!email || !password) {

        return res.status(400).json({

            success: false,

            message:
                "Email and password are required"

        });

    }


    // Find user

    const sql = `
        SELECT
            user_id,
            full_name,
            email,
            password,
            phone,
            address,
            village,
            role
        FROM users
        WHERE email = ?
    `;


    db.query(
        sql,
        [email],
        async (err, result) => {

            if (err) {

                console.error(
                    "Login DB Error:",
                    err
                );

                return res.status(500).json({

                    success: false,

                    message: err.message

                });

            }


            if (result.length === 0) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password"

                });

            }


            const user = result[0];


            // Compare password

            const passwordMatch =
                await bcrypt.compare(
                    password,
                    user.password
                );


            if (!passwordMatch) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password"

                });

            }


            // =====================================
            // IMPORTANT
            // JWT MUST CONTAIN user_id
            // =====================================

            const token = jwt.sign(

                {
                    user_id: user.user_id,

                    full_name: user.full_name,

                    email: user.email,

                    role: user.role

                },

                process.env.JWT_SECRET,

                {
                    expiresIn: "1d"
                }

            );


            // Don't send password to frontend

            delete user.password;


            res.status(200).json({

                success: true,

                message: "Login Successful",

                token: token,

                user: user

            });

        }
    );

};