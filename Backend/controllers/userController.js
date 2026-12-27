const userModel = require("../models/userModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const { sendPasswordResetEmail } = require("../utils/mailer");

const getConfiguredGoogleClientId = () => {
    const raw = process.env.GOOGLE_CLIENT_ID ? String(process.env.GOOGLE_CLIENT_ID).trim() : "";
    if (!raw || /your_google_client_id|placeholder/i.test(raw)) {
        return "";
    }
    return raw;
};

// ======================================================
// PASSWORD VALIDATION
// ======================================================
const isStrongPassword = (password) => {
    return (
        typeof password === "string" &&
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password)
    );
};

// ======================================================
// HELPER: FIND USER FOR PASSWORD RECOVERY
// ======================================================
const findRecoveryUser = (identifier, method) =>
    new Promise((resolve, reject) => {
        userModel.findUserByIdentifier(
            identifier,
            method,
            (err, results) => {
                if (err) return reject(err);
                resolve(results?.[0] || null);
            }
        );
    });

// ======================================================
// HELPER: CONVERT CALLBACK MODEL FUNCTIONS TO PROMISES
// ======================================================
const modelCall = (fn, ...args) =>
    new Promise((resolve, reject) => {
        fn(...args, (err, result) => {
            if (err) return reject(err);
            resolve(result);
        });
    });

// ======================================================
// REGISTER USER
// ======================================================
const registerUser = async (req, res) => {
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

        // Required fields
        if (
            !full_name ||
            !String(full_name).trim() ||
            !password ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Full name and password are required."
            });
        }

        // Validate email if provided
        if (
            email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        // Hash password before saving
        const hashedPassword = await bcrypt.hash(password, 10);

        const userData = {
            full_name: String(full_name).trim(),
            email: email ? String(email).trim().toLowerCase() : null,
            password: hashedPassword,
            phone: phone ? String(phone).trim() : null,
            address: address || null,
            village: village || null,
            role: role || "farmer"
        };

        userModel.registerUser(userData, (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        success: false,
                        message: "Email or phone number already exists."
                    });
                }

                console.error("Registration error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Registration failed."
                });
            }

            return res.status(201).json({
                success: true,
                message: "Registration successful.",
                userId: result.insertId
            });
        });
    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
};

// ======================================================
// LOGIN USER
// ======================================================
const loginUser = (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email/mobile and password are required."
        });
    }

    userModel.findUserByEmail(email, async (err, results) => {
        if (err) {
            console.error("Login database error:", err);

            return res.status(500).json({
                success: false,
                message: "Login failed."
            });
        }

        if (!results || results.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials."
            });
        }

        try {
            const user = results[0];

            const passwordMatches = await bcrypt.compare(
                password,
                user.password
            );

            if (!passwordMatches) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials."
                });
            }

            if (!process.env.JWT_SECRET) {
                console.error("JWT_SECRET is not configured.");

                return res.status(500).json({
                    success: false,
                    message: "Server authentication configuration error."
                });
            }

            const token = jwt.sign(
                {
                    user_id: user.user_id,
                    email: user.email || null,
                    role: user.role
                },
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );

            console.log(
                `Login successful: user_id=${user.user_id}, role=${user.role}, email=${user.email || "none"}`
            );

            return res.status(200).json({
                success: true,
                message: "Login successful.",
                token,
                user: {
                    user_id: user.user_id,
                    full_name: user.full_name,
                    email: user.email,
                    phone: user.phone,
                    upi_id: user.upi_id || null,
                    role: user.role
                }
            });
        } catch (error) {
            console.error("Login error:", error);

            return res.status(500).json({
                success: false,
                message: "Login failed."
            });
        }
    });
};

// ======================================================
// FORGOT PASSWORD: SEND PASSWORD RESET LINK & EMAIL OTP
// ======================================================
const forgotPassword = async (req, res) => {
    try {
        const { method = "email", identifier, email } = req.body || {};
        const rawIdentifier = identifier || email;

        if (!rawIdentifier || !String(rawIdentifier).trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email or mobile number."
            });
        }

        // Mobile SMS provider is not configured yet
        if (method === "mobile") {
            return res.status(501).json({
                success: false,
                message: "Mobile OTP is not configured yet. Please use email recovery."
            });
        }

        if (method !== "email") {
            return res.status(400).json({
                success: false,
                message: "Invalid recovery method."
            });
        }

        const normalizedEmail = String(rawIdentifier).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const user = await findRecoveryUser(normalizedEmail, "email");

        // Verify email exists in the users table before sending reset email
        if (!user || !user.email) {
            return res.status(404).json({
                success: false,
                message: "No account found with this registered email address."
            });
        }

        // Invalidate any previous unused reset tokens and OTPs for this user
        await modelCall(userModel.invalidateUserResetTokens, user.user_id);
        await modelCall(userModel.deleteResetOTPs, user.user_id);

        // Generate secure, unique, time-limited password reset token (15 minutes)
        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        await modelCall(
            userModel.saveResetToken,
            user.user_id,
            tokenHash,
            expiresAt
        );

        // Also generate six-digit OTP for compatibility with existing OTP step
        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        await modelCall(
            userModel.saveResetOTP,
            user.user_id,
            otpHash,
            expiresAt
        );

        const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
        const resetLink = `${frontendUrl}/forgot-password?token=${rawToken}`;

        try {
            await sendPasswordResetEmail({
                to: user.email,
                fullName: user.full_name,
                resetLink,
                otp,
                expiresMinutes: 15
            });
            console.log(`Password reset email dispatched to user_id=${user.user_id} (${user.email})`);
        } catch (emailError) {
            console.error("Password reset email delivery failed:", emailError.message);

            await modelCall(userModel.invalidateUserResetTokens, user.user_id);
            await modelCall(userModel.deleteResetOTPs, user.user_id);

            return res.status(500).json({
                success: false,
                message: "Unable to send the password reset email. Check your email configuration."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password reset link and OTP have been sent to your registered email address."
        });
    } catch (error) {
        console.error("Forgot password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process the password reset request."
        });
    }
};

// ======================================================
// VERIFY PASSWORD RESET TOKEN (FROM EMAIL LINK)
// ======================================================
const verifyResetToken = async (req, res) => {
    try {
        const rawToken = String(req.query?.token || req.body?.token || "").trim();

        if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
            return res.status(400).json({
                success: false,
                message: "Invalid password reset link."
            });
        }

        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        const records = await modelCall(userModel.findResetTokenByHash, tokenHash);
        const record = records?.[0];

        if (!record) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link."
            });
        }

        if (record.used_at) {
            return res.status(400).json({
                success: false,
                message: "This password reset link has already been used. Please request a new one."
            });
        }

        if (new Date(record.expires_at).getTime() <= Date.now()) {
            return res.status(400).json({
                success: false,
                message: "This password reset link has expired. Please request a new one."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password reset link verified."
        });
    } catch (error) {
        console.error("Verify reset token error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify password reset link."
        });
    }
};

// ======================================================
// VERIFY RESET OTP
// ======================================================
const verifyResetOTP = async (req, res) => {
    try {
        const { method = "email", identifier, otp } = req.body;

        if (method === "mobile") {
            return res.status(501).json({
                success: false,
                message: "Mobile OTP is not configured yet. Please use email recovery."
            });
        }

        if (
            method !== "email" ||
            !identifier ||
            !/^\d{6}$/.test(String(otp || ""))
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email and six-digit OTP."
            });
        }

        const user = await findRecoveryUser(
            String(identifier).trim(),
            "email"
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP."
            });
        }

        const records = await modelCall(
            userModel.findLatestResetOTP,
            user.user_id
        );

        const record = records?.[0];

        if (
            !record ||
            record.verified_at ||
            new Date(record.expires_at).getTime() <= Date.now() ||
            record.attempts >= 5
        ) {
            return res.status(400).json({
                success: false,
                message: "OTP is invalid, expired, or locked. Request a new OTP."
            });
        }

        const otpMatches = await bcrypt.compare(
            String(otp),
            record.otp_hash
        );

        if (!otpMatches) {
            await modelCall(
                userModel.incrementResetOTPAttempts,
                record.id
            );

            return res.status(400).json({
                success: false,
                message: "Incorrect OTP."
            });
        }

        await modelCall(
            userModel.markResetOTPVerified,
            record.id
        );

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully."
        });
    } catch (error) {
        console.error("OTP verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify OTP."
        });
    }
};

// ======================================================
// RESET PASSWORD (SUPPORTS RESET TOKEN LINK OR OTP)
// ======================================================
const resetPassword = async (req, res) => {
    try {
        const {
            method = "email",
            identifier,
            otp,
            token,
            newPassword,
            confirmPassword
        } = req.body || {};

        if (!newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Complete all required password reset fields."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        if (!isStrongPassword(newPassword)) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
            });
        }

        // Token-based reset (from email reset link)
        if (token) {
            const rawToken = String(token).trim();
            if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or expired password reset link."
                });
            }

            const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
            const records = await modelCall(userModel.findResetTokenByHash, tokenHash);
            const record = records?.[0];

            if (!record) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or expired password reset link."
                });
            }

            if (record.used_at) {
                return res.status(400).json({
                    success: false,
                    message: "This password reset link has already been used. Please request a new one."
                });
            }

            if (new Date(record.expires_at).getTime() <= Date.now()) {
                return res.status(400).json({
                    success: false,
                    message: "This password reset link has expired. Please request a new one."
                });
            }

            const hashedPassword = await bcrypt.hash(newPassword, 10);

            await modelCall(
                userModel.resetPassword,
                record.user_id,
                hashedPassword
            );

            // Invalidate the reset token and any pending OTPs after successful reset
            await modelCall(userModel.markResetTokenUsed, record.id);
            await modelCall(userModel.invalidateUserResetTokens, record.user_id);
            await modelCall(userModel.deleteResetOTPs, record.user_id);

            console.log(`Password reset via token completed for user_id=${record.user_id}`);

            return res.status(200).json({
                success: true,
                message: "Password reset successfully. Please log in with your new password."
            });
        }

        // Existing OTP-based reset fallback
        if (method === "mobile") {
            return res.status(501).json({
                success: false,
                message: "Mobile OTP is not configured yet. Please use email recovery."
            });
        }

        if (
            method !== "email" ||
            !identifier ||
            !/^\d{6}$/.test(String(otp || ""))
        ) {
            return res.status(400).json({
                success: false,
                message: "Complete all required password reset fields."
            });
        }

        const user = await findRecoveryUser(
            String(identifier).trim(),
            "email"
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP."
            });
        }

        const records = await modelCall(
            userModel.findLatestResetOTP,
            user.user_id
        );

        const record = records?.[0];

        if (
            !record ||
            !record.verified_at ||
            new Date(record.expires_at).getTime() <= Date.now() ||
            record.attempts >= 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Verify a valid OTP before resetting your password."
            });
        }

        const otpMatches = await bcrypt.compare(
            String(otp),
            record.otp_hash
        );

        if (!otpMatches) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP."
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await modelCall(
            userModel.resetPassword,
            user.user_id,
            hashedPassword
        );

        // Invalidate the OTP and any active reset tokens after successful reset
        await modelCall(userModel.deleteResetOTPs, user.user_id);
        await modelCall(userModel.invalidateUserResetTokens, user.user_id);

        console.log(`Password reset via OTP completed for user_id=${user.user_id}`);

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in with your new password."
        });
    } catch (error) {
        console.error("Reset password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password."
        });
    }
};

// ======================================================
// GET CURRENT SESSION / USER
// ======================================================
const getCurrentUser = (req, res) => {
    const userId = req.user.user_id;
    userModel.findUserById(userId, (err, results) => {
        if (err || !results || results.length === 0) {
            return res.status(401).json({
                success: false,
                message: "User session expired or user not found."
            });
        }
        const user = results[0];
        return res.status(200).json({
            success: true,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                upi_id: user.upi_id || null,
                role: user.role,
                address: user.address,
                village: user.village
            }
        });
    });
};

// ======================================================
// GOOGLE OAUTH CONFIG & SIGN-IN
// ======================================================
const getGoogleConfig = (req, res) => {
    const clientId = getConfiguredGoogleClientId();
    return res.status(200).json({
        success: true,
        configured: Boolean(clientId),
        clientId: clientId || ""
    });
};

const googleAuth = async (req, res) => {
    try {
        const clientId = getConfiguredGoogleClientId();
        if (!clientId) {
            return res.status(500).json({
                success: false,
                code: "GOOGLE_CLIENT_ID_MISSING",
                message: "Google Sign-In is not configured on the server (missing GOOGLE_CLIENT_ID)."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error."
            });
        }

        const credential = String(req.body?.credential || "").trim();
        if (!credential) {
            return res.status(400).json({
                success: false,
                message: "Google Sign-In credential is required."
            });
        }

        const rawRole = req.body?.role ? String(req.body.role).trim().toLowerCase() : null;
        if (rawRole && !["farmer", "buyer", "admin"].includes(rawRole)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account role selected."
            });
        }

        const oauthClient = new OAuth2Client(clientId);
        let payload;
        try {
            const ticket = await oauthClient.verifyIdToken({
                idToken: credential,
                audience: clientId
            });
            payload = ticket.getPayload();
        } catch (verifyError) {
            console.error("Google token verification failed:", verifyError.message);
            return res.status(401).json({
                success: false,
                message: "Invalid or expired Google sign-in token. Please try again."
            });
        }

        if (!payload?.email || payload.email_verified !== true) {
            return res.status(401).json({
                success: false,
                message: "Your Google account email is not verified."
            });
        }

        const normalizedEmail = String(payload.email).trim().toLowerCase();
        const googleName = String(payload.name || normalizedEmail.split("@")[0] || "SmartFarm User")
            .trim()
            .slice(0, 100);

        const buildAuthResponse = (user, statusCode = 200) => {
            const token = jwt.sign(
                {
                    user_id: user.user_id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );

            return res.status(statusCode).json({
                success: true,
                message: "Signed in with Google successfully.",
                token,
                user: {
                    user_id: user.user_id,
                    full_name: user.full_name,
                    email: user.email,
                    phone: user.phone || null,
                    upi_id: user.upi_id || null,
                    role: user.role,
                    address: user.address || null,
                    village: user.village || null
                }
            });
        };

        const existingRows = await modelCall(userModel.findUserByEmail, normalizedEmail);
        const existingUser = existingRows?.[0];

        if (existingUser) {
            if (rawRole && existingUser.role !== rawRole) {
                return res.status(403).json({
                    success: false,
                    message: `This Google account is registered as ${existingUser.role}. Please select ${existingUser.role}.`
                });
            }

            if (!existingUser.email_verified) {
                await modelCall(userModel.markEmailVerified, existingUser.user_id).catch(() => {});
            }

            console.log(`Google login successful: user_id=${existingUser.user_id}, role=${existingUser.role}, email=${existingUser.email}`);
            return buildAuthResponse(existingUser, 200);
        }

        // Prevent automatic Admin account creation via Google Sign-In
        if (rawRole === "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin accounts cannot be created via Google Sign-In. Please sign in with an existing admin account."
            });
        }

        const assignedRole = rawRole === "buyer" ? "buyer" : "farmer";
        const randomPassword = crypto.randomBytes(32).toString("hex");
        const hashedPassword = await bcrypt.hash(randomPassword, 10);

        try {
            const insertResult = await modelCall(userModel.registerUser, {
                full_name: googleName,
                email: normalizedEmail,
                password: hashedPassword,
                phone: null,
                upi_id: null,
                address: null,
                village: null,
                role: assignedRole,
                email_verified: 1
            });

            const createdRows = await modelCall(userModel.findUserById, insertResult.insertId);
            const createdUser = createdRows?.[0] || {
                user_id: insertResult.insertId,
                full_name: googleName,
                email: normalizedEmail,
                phone: null,
                upi_id: null,
                role: assignedRole,
                address: null,
                village: null
            };

            console.log(`Google user created & signed in: user_id=${createdUser.user_id}, role=${createdUser.role}, email=${createdUser.email}`);
            return buildAuthResponse(createdUser, 201);
        } catch (insertErr) {
            if (insertErr.code === "ER_DUP_ENTRY") {
                const retryRows = await modelCall(userModel.findUserByEmail, normalizedEmail);
                const retryUser = retryRows?.[0];
                if (retryUser) {
                    if (rawRole && retryUser.role !== rawRole) {
                        return res.status(403).json({
                            success: false,
                            message: `This Google account is registered as ${retryUser.role}. Please select ${retryUser.role}.`
                        });
                    }
                    return buildAuthResponse(retryUser, 200);
                }
            }
            throw insertErr;
        }
    } catch (error) {
        console.error("Google auth error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to complete Google Sign-In. Please try again."
        });
    }
};

// ======================================================
// LOGOUT USER
// ======================================================
const logoutUser = (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Logged out successfully."
    });
};

// ======================================================
// EXPORT CONTROLLERS
// ======================================================
module.exports = {
    registerUser,
    loginUser,
    googleAuth,
    getGoogleConfig,
    getCurrentUser,
    logoutUser,
    forgotPassword,
    verifyResetOTP,
    verifyResetToken,
    resetPassword
};