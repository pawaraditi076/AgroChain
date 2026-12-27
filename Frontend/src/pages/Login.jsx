import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";
import { GoogleLogin } from "@react-oauth/google";
import { connectSocket } from "../socket";

import "../styles/login.css";

function Login() {
    const navigate = useNavigate();

    const { success, error: errorToast } = useToast();

    const [role, setRole] = useState("farmer");
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get("expired")) {
            setError("Your session has expired. Please sign in again to continue.");
        }
    }, []);

    // Redirect based on the actual authenticated user's role.
    const redirectUser = (user) => {
        if (user.role === "farmer") {
            navigate("/farmer-dashboard");
        } else if (user.role === "buyer") {
            navigate("/buyer-dashboard");
        } else if (user.role === "admin") {
            navigate("/admin");
        }
    };

    // Save authentication details and connect notifications.
    const saveLogin = (data) => {
        const user = data.user;

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(user));

        if (user.role === "farmer") {
            localStorage.setItem("farmer", JSON.stringify(user));
        } else {
            localStorage.removeItem("farmer");
        }

        connectSocket(data.token);
        redirectUser(user);
    };

    // Email OR mobile number login.
    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        const value = identifier.trim();
        const normalizedMobile = value.replace(/[\s-]/g, "");

        if (!value || !password) {
            const message =
                "Please enter your email/mobile number and password.";

            setError(message);
            errorToast(message);
            return;
        }

        const isEmail =
            /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

        const isMobile =
            /^[6-9]\d{9}$/.test(normalizedMobile);

        if (!isEmail && !isMobile) {
            const message =
                "Enter a valid email address or 10-digit Indian mobile number.";

            setError(message);
            errorToast(message);
            return;
        }

        try {
            setLoading(true);

            // The existing backend accepts the identifier in its "email"
            // field. userModel.findUserByEmail searches email OR phone.
            const response = await API.post("/users/login", {
                email: isEmail
                    ? value.toLowerCase()
                    : normalizedMobile,
                password,
            });

            if (!response.data?.success) {
                const message =
                    response.data?.message || "Login failed.";

                setError(message);
                errorToast(message);
                return;
            }

            const user = response.data.user;

            // Ensure the selected role matches the account.
            if (user.role !== role) {
                const message =
                    `This account is registered as ${user.role}. Please select ${user.role}.`;

                setError(message);
                errorToast(message);
                return;
            }

            saveLogin(response.data);
            success("Login successful!");
        } catch (err) {
            console.error("Login Error:", err);

            const message =
                err.response?.data?.message ||
                "Invalid email/mobile number or password.";

            setError(message);
            errorToast(message);
        } finally {
            setLoading(false);
        }
    };

    const hasGoogleClientId = Boolean(
        String(
            import.meta.env.VITE_GOOGLE_CLIENT_ID ||
            (typeof window !== "undefined" ? window.__SMARTFARM_GOOGLE_CLIENT_ID__ : "") ||
            ""
        ).trim()
    );

    // Google login.
    const handleGoogleSuccess = async (googleResponse) => {
        setError("");

        if (!googleResponse?.credential) {
            const message =
                "Google did not return a sign-in credential. Please try again.";

            setError(message);
            errorToast(message);
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/users/google", {
                credential: googleResponse.credential,
                role,
            });

            if (!response.data?.success) {
                const message =
                    response.data?.message || "Google Sign-In failed.";

                setError(message);
                errorToast(message);
                return;
            }

            const user = response.data.user;

            if (user.role !== role) {
                const message =
                    `This Google account is registered as ${user.role}. Please select ${user.role}.`;

                setError(message);
                errorToast(message);
                return;
            }

            saveLogin(response.data);
            success("Signed in with Google successfully!");
        } catch (err) {
            console.error("Google Login Error:", err);

            const message =
                err.response?.data?.message ||
                (err.code === "ERR_NETWORK"
                    ? "Network error: unable to reach authentication server."
                    : err.message) ||
                "Google Sign-In failed. Please try again.";

            setError(message);
            errorToast(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="login-page">
            <div className="login-card">
                <div className="login-heading">
                    <span className="welcome-text">
                        WELCOME BACK
                    </span>

                    <h1>Log in to SmartFarm</h1>

                    <p>Access your SmartFarm account.</p>
                </div>

                {/* ROLE SELECTION */}
                <div className="role-buttons">
                    <button
                        type="button"
                        className={
                            role === "farmer"
                                ? "role-btn active"
                                : "role-btn"
                        }
                        onClick={() => {
                            setRole("farmer");
                            setError("");
                        }}
                        disabled={loading}
                    >
                        🌱 Farmer
                    </button>

                    <button
                        type="button"
                        className={
                            role === "buyer"
                                ? "role-btn active"
                                : "role-btn"
                        }
                        onClick={() => {
                            setRole("buyer");
                            setError("");
                        }}
                        disabled={loading}
                    >
                        🛒 Buyer
                    </button>

                    <button
                        type="button"
                        className={
                            role === "admin"
                                ? "role-btn active"
                                : "role-btn"
                        }
                        onClick={() => {
                            setRole("admin");
                            setError("");
                        }}
                        disabled={loading}
                    >
                        🛡️ Admin
                    </button>
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                    <div className="login-error" role="alert">
                        {error}
                    </div>
                )}

                {/* LOGIN FORM */}
                <form
                    className="login-form"
                    onSubmit={handleLogin}
                >
                    <label htmlFor="loginIdentifier">
                        Email or Mobile Number
                    </label>

                    <input
                        id="loginIdentifier"
                        type="text"
                        placeholder="you@example.com or 10-digit mobile"
                        value={identifier}
                        onChange={(e) =>
                            setIdentifier(e.target.value)
                        }
                        autoComplete="username"
                        maxLength={254}
                        required
                        disabled={loading}
                    />

                    <label htmlFor="loginPassword">
                        Password
                    </label>

                    <div className="password-box">
                        <input
                            id="loginPassword"
                            type={
                                showPassword ? "text" : "password"
                            }
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) =>
                                setPassword(e.target.value)
                            }
                            autoComplete="current-password"
                            required
                            disabled={loading}
                        />

                        <button
                            type="button"
                            className="show-password"
                            onClick={() =>
                                setShowPassword(!showPassword)
                            }
                            aria-label={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                            disabled={loading}
                        >
                            {showPassword ? "🙈" : "👁"}
                        </button>
                    </div>

                    <div className="forgot-password">
                        <Link to="/forgot-password">
                            Forgot password?
                        </Link>
                    </div>

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Logging in..."
                            : `Log in as ${
                                  role.charAt(0).toUpperCase() +
                                  role.slice(1)
                              }`}
                    </button>
                </form>

                {/* GOOGLE LOGIN SEPARATOR */}
                <div className="login-divider">
                    <span />
                    <span>OR</span>
                    <span />
                </div>

                {/* GOOGLE LOGIN */}
                <div className="google-login">
                    {hasGoogleClientId ? (
                        <GoogleLogin
                            onSuccess={handleGoogleSuccess}
                            onError={() => {
                                const message =
                                    "Google Sign-In was cancelled or failed.";

                                setError(message);
                                errorToast(message);
                            }}
                            text="continue_with"
                            shape="rectangular"
                            theme="outline"
                            size="large"
                            width="300"
                            useOneTap={false}
                        />
                    ) : (
                        <button
                            type="button"
                            className="role-btn"
                            style={{ width: "300px" }}
                            onClick={() => {
                                const message =
                                    "Google Sign-In is unavailable: Google OAuth Client ID is not configured.";
                                setError(message);
                                errorToast(message);
                            }}
                            disabled={loading}
                        >
                            Continue with Google
                        </button>
                    )}
                </div>

                {/* REGISTRATION LINK */}
                <p className="register-text">
                    Don't have an account?{" "}
                    <Link to="/register">Register</Link>
                </p>
            </div>
        </main>
    );
}

export default Login;