import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import API from "../services/api";

import "../styles/forgotPassword.css";

function ForgotPassword() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);


    const handleResetPassword = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");


        if (newPassword !== confirmPassword) {

            setError("Passwords do not match");

            return;
        }


        if (newPassword.length < 6) {

            setError(
                "Password must be at least 6 characters"
            );

            return;
        }


        try {

            setLoading(true);

            const response = await API.put(
                "/users/reset-password",
                {
                    email,
                    newPassword,
                    confirmPassword
                }
            );


            if (response.data.success) {

                setSuccess(
                    "Password reset successfully! Redirecting to login..."
                );


                setEmail("");
                setNewPassword("");
                setConfirmPassword("");


                setTimeout(() => {

                    navigate("/login");

                }, 1500);

            }

        }

        catch (error) {

            console.log(
                "Reset Password Error:",
                error
            );


            if (error.response) {

                setError(
                    error.response.data.message ||
                    "Password reset failed"
                );

            }

            else {

                setError(
                    "Cannot connect to server"
                );

            }

        }

        finally {

            setLoading(false);

        }

    };


    return (

        <>
            <Navbar />

            <main className="forgot-page">

                <div className="forgot-card">

                    <div className="forgot-icon">
                        🔐
                    </div>


                    <div className="forgot-heading">

                        <span>
                            ACCOUNT RECOVERY
                        </span>

                        <h1>
                            Reset Password
                        </h1>

                        <p>
                            Enter your email and create
                            a new password.
                        </p>

                    </div>


                    {error && (

                        <div className="forgot-error">
                            {error}
                        </div>

                    )}


                    {success && (

                        <div className="forgot-success">
                            {success}
                        </div>

                    )}


                    <form
                        className="forgot-form"
                        onSubmit={handleResetPassword}
                    >

                        <label>
                            Email
                        </label>

                        <input
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            required
                        />


                        <label>
                            New Password
                        </label>

                        <div className="forgot-password-input">

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(
                                        e.target.value
                                    )
                                }
                                required
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword(
                                        !showPassword
                                    )
                                }
                            >
                                {showPassword ? "🙈" : "👁"}
                            </button>

                        </div>


                        <label>
                            Confirm Password
                        </label>

                        <div className="forgot-password-input">

                            <input
                                type={
                                    showConfirmPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(
                                        e.target.value
                                    )
                                }
                                required
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowConfirmPassword(
                                        !showConfirmPassword
                                    )
                                }
                            >
                                {showConfirmPassword ? "🙈" : "👁"}
                            </button>

                        </div>


                        <button
                            type="submit"
                            className="reset-password-button"
                            disabled={loading}
                        >

                            {loading
                                ? "Resetting..."
                                : "Reset Password"
                            }

                        </button>

                    </form>


                    <a
                        href="/login"
                        className="back-login"
                    >
                        ← Back to Login
                    </a>

                </div>

            </main>
        </>
    );
}

export default ForgotPassword;