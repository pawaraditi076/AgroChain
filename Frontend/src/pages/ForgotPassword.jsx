import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";
import "../styles/forgotPassword.css";

function ForgotPassword() {
    const navigate = useNavigate();
    const { success: successToast, error: errorToast } = useToast();

    const [method, setMethod] = useState("email");
    const [contact, setContact] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [step, setStep] = useState(1);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const showError = (message) => {
        setError(message);
        errorToast(message);
    };

    const normalizedContact =
        method === "email"
            ? contact.trim().toLowerCase()
            : contact.replace(/[\s-]/g, "");

    const handleRequestOTP = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (method === "email") {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedContact)) {
                showError("Please enter a valid email address.");
                return;
            }
        } else if (!/^[6-9]\d{9}$/.test(normalizedContact)) {
            showError("Enter a valid 10-digit Indian mobile number.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/users/forgot-password", {
                method,
                identifier: normalizedContact
            });

            if (response.data.success) {
                setStep(2);
                setSuccess(
                    method === "email"
                        ? "Check your email for the OTP."
                        : "Check your mobile for the OTP."
                );
                successToast("OTP request submitted successfully.");
            } else {
                showError(response.data.message || "Unable to request OTP.");
            }
        } catch (err) {
            showError(
                err.response?.data?.message ||
                "Unable to request OTP. Check the server and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!/^\d{6}$/.test(otp)) {
            showError("Enter the six-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/users/verify-reset-otp", {
                method,
                identifier: normalizedContact,
                otp: otp.trim()
            });

            if (response.data.success) {
                setStep(3);
                setSuccess("OTP verified. Create your new password.");
                successToast("OTP verified successfully.");
            } else {
                showError(response.data.message || "OTP verification failed.");
            }
        } catch (err) {
            showError(
                err.response?.data?.message ||
                "OTP verification failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (newPassword !== confirmPassword) {
            showError("Passwords do not match.");
            return;
        }

        if (
            newPassword.length < 8 ||
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/\d/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            showError(
                "Use at least 8 characters, including uppercase, lowercase, a number, and a special character."
            );
            return;
        }

        try {
            setLoading(true);

            const response = await API.put("/users/reset-password", {
                method,
                identifier: normalizedContact,
                otp: otp.trim(),
                newPassword,
                confirmPassword
            });

            if (response.data.success) {
                setSuccess("Password reset successfully. Redirecting to login...");
                successToast("Password reset successfully.");

                setContact("");
                setOtp("");
                setNewPassword("");
                setConfirmPassword("");

                setTimeout(() => navigate("/login"), 1500);
            } else {
                showError(response.data.message || "Password reset failed.");
            }
        } catch (err) {
            showError(
                err.response?.data?.message ||
                "Password reset failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const changeMethod = (nextMethod) => {
        setMethod(nextMethod);
        setContact("");
        setOtp("");
        setError("");
        setSuccess("");
        setStep(1);
    };

    return (
        <>
            <Navbar />

            <main className="forgot-page">
                <div className="forgot-card">
                    <div className="forgot-icon">🔐</div>

                    <div className="forgot-heading">
                        <span>ACCOUNT RECOVERY</span>
                        <h1>Reset Password</h1>
                        <p>
                            {step === 1 && "Choose how you want to receive your OTP."}
                            {step === 2 && "Enter the OTP sent to your selected contact."}
                            {step === 3 && "Create a strong new password."}
                        </p>
                    </div>

                    {error && <div className="forgot-error">{error}</div>}
                    {success && <div className="forgot-success">{success}</div>}

                    {step === 1 && (
                        <form className="forgot-form" onSubmit={handleRequestOTP}>
                            <label>Receive OTP through</label>

                            <div className="reset-method-options">
                                <button
                                    type="button"
                                    className={`reset-method-option ${
                                        method === "email" ? "active" : ""
                                    }`}
                                    onClick={() => changeMethod("email")}
                                >
                                    ✉️ Email
                                </button>

                                <button
                                    type="button"
                                    className={`reset-method-option ${
                                        method === "mobile" ? "active" : ""
                                    }`}
                                    onClick={() => changeMethod("mobile")}
                                >
                                    📱 Mobile Number
                                </button>
                            </div>

                            <label htmlFor="reset-contact">
                                {method === "email" ? "Registered Email" : "Registered Mobile Number"}
                            </label>

                            <input
                                id="reset-contact"
                                type={method === "email" ? "email" : "tel"}
                                inputMode={method === "email" ? "email" : "numeric"}
                                autoComplete={method === "email" ? "email" : "tel"}
                                placeholder={
                                    method === "email"
                                        ? "you@example.com"
                                        : "Enter 10-digit mobile number"
                                }
                                maxLength={method === "mobile" ? 10 : 254}
                                value={contact}
                                onChange={(e) => setContact(e.target.value)}
                                required
                            />

                            <button
                                type="submit"
                                className="reset-password-button"
                                disabled={loading}
                            >
                                {loading ? "Sending OTP..." : "Send OTP"}
                            </button>
                        </form>
                    )}

                    {step === 2 && (
                        <form className="forgot-form" onSubmit={handleVerifyOTP}>
                            <label htmlFor="reset-otp">Six-digit OTP</label>

                            <input
                                id="reset-otp"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="Enter OTP"
                                maxLength={6}
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                }
                                required
                            />

                            <button
                                type="submit"
                                className="reset-password-button"
                                disabled={loading}
                            >
                                {loading ? "Verifying..." : "Verify OTP"}
                            </button>

                            <button
                                type="button"
                                className="reset-secondary-button"
                                disabled={loading}
                                onClick={() => {
                                    setStep(1);
                                    setOtp("");
                                    setError("");
                                    setSuccess("");
                                }}
                            >
                                Change Email or Mobile Number
                            </button>
                        </form>
                    )}

                    {step === 3 && (
                        <form className="forgot-form" onSubmit={handleResetPassword}>
                            <label htmlFor="new-password">New Password</label>

                            <div className="forgot-password-input">
                                <input
                                    id="new-password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter new password"
                                    autoComplete="new-password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? "🙈" : "👁"}
                                </button>
                            </div>

                            <label htmlFor="confirm-password">Confirm Password</label>

                            <div className="forgot-password-input">
                                <input
                                    id="confirm-password"
                                    type={showConfirmPassword ? "text" : "password"}
                                    placeholder="Confirm new password"
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(!showConfirmPassword)
                                    }
                                    aria-label={
                                        showConfirmPassword ? "Hide password" : "Show password"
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
                                {loading ? "Resetting..." : "Reset Password"}
                            </button>
                        </form>
                    )}

                    <a href="/login" className="back-login">
                        ← Back to Login
                    </a>
                </div>
            </main>
        </>
    );
}

export default ForgotPassword;