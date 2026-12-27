
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";
import "../styles/register.css";

function Register() {
    const navigate = useNavigate();
    const { success: successToast, error: errorToast } = useToast();

    const [role, setRole] = useState("farmer");
    const [adminRegistrationCode, setAdminRegistrationCode] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [village, setVillage] = useState("");
    const [address, setAddress] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const validateForm = () => {
        const name = fullName.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const mobile = phone.replace(/[\s-]/g, "");

        if (name.length < 2 || name.length > 100) {
            return "Full name must contain 2 to 100 characters.";
        }

        if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(name)) {
            return "Enter a valid full name.";
        }

        if (
            normalizedEmail !== "" &&
            (
                normalizedEmail.length > 100 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)
            )
        ) {
            return "Enter a valid email address.";
        }

        if (!/^[6-9]\d{9}$/.test(mobile)) {
            return "Enter a valid 10-digit Indian mobile number.";
        }

        if (role === "farmer") {
            if (!village.trim()) {
                return "Village is required for farmers.";
            }

            if (village.trim().length > 100) {
                return "Village cannot exceed 100 characters.";
            }
        }

        if (address.trim().length < 3 || address.trim().length > 255) {
            return "Address must contain 3 to 255 characters.";
        }

        if (password.length < 6 || password.length > 128) {
            return "Password must contain 6 to 128 characters.";
        }

        if (!/[A-Z]/.test(password)) {
            return "Password must contain an uppercase letter.";
        }

        if (!/[a-z]/.test(password)) {
            return "Password must contain a lowercase letter.";
        }

        if (!/\d/.test(password)) {
            return "Password must contain a number.";
        }

        if (!/[^A-Za-z0-9\s]/.test(password)) {
            return "Password must contain a special character.";
        }

        if (password !== confirmPassword) {
            return "Passwords do not match.";
        }

        if (!["farmer", "buyer", "admin"].includes(role)) {
            return "Please select a valid account role.";
        }

        if (role === "admin" && !adminRegistrationCode.trim()) {
            return "Admin registration code is required.";
        }

        return "";
    };

    const handleRegister = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            errorToast(validationError);
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/users/register", {
                full_name: fullName.trim(),
                email: email.trim()
                    ? email.trim().toLowerCase()
                    : null,
                password,
                phone: phone.replace(/[\s-]/g, ""),
                address: address.trim(),
                village: role === "farmer" ? village.trim() : null,
                role,
                ...(role === "admin"
                    ? {
                          admin_registration_code:
                              adminRegistrationCode.trim(),
                      }
                    : {}),
            });

            if (response.data?.success) {
                const message =
                    "Registration successful! Redirecting to login...";

                setSuccess(message);
                successToast("Registration successful!");

                setFullName("");
                setEmail("");
                setPhone("");
                setVillage("");
                setAddress("");
                setAdminRegistrationCode("");
                setPassword("");
                setConfirmPassword("");
                setShowPassword(false);
                setShowConfirmPassword(false);

                setTimeout(() => {
                    navigate("/login");
                }, 1500);
            } else {
                const message =
                    response.data?.message || "Registration failed.";

                setError(message);
                errorToast(message);
            }
        } catch (err) {
            console.error("Registration Error:", err);

            const message =
                err.response?.data?.message ||
                "Cannot connect to server. Check your backend.";

            setError(message);
            errorToast(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="register-page">
            <div className="register-card">
                <div className="register-heading">
                    <span className="register-label">
                        JOIN SMARTFARM
                    </span>

                    <h1>Create Your Account</h1>

                    <p>
                        Join SmartFarm and start your smart farming journey.
                    </p>
                </div>

                {/* ROLE SELECTION: FARMER, BUYER, ADMIN */}
                <div className="register-role">
                    <label>Register As</label>

                    <div className="role-selection">
                        <button
                            type="button"
                            className={
                                role === "farmer"
                                    ? "register-role-active"
                                    : "register-role-btn"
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
                                    ? "register-role-active"
                                    : "register-role-btn"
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
                                    ? "register-role-active"
                                    : "register-role-btn"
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
                </div>

                {error && (
                    <div className="register-error" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="register-success" role="status">
                        {success}
                    </div>
                )}

                <form
                    className="register-form"
                    onSubmit={handleRegister}
                    noValidate
                >
                    <label htmlFor="fullName">Full Name</label>

                    <input
                        id="fullName"
                        type="text"
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        autoComplete="name"
                        maxLength={100}
                        required
                        disabled={loading}
                    />

                    <label htmlFor="email">Email (Optional)</label>

                    <input
                        id="email"
                        type="email"
                        placeholder="you@example.com (optional)"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        maxLength={100}
                        disabled={loading}
                    />

                    <p className="register-hint">
                        No email address? Register using your mobile number.
                    </p>

                    <label htmlFor="phone">Mobile Number</label>

                    <input
                        id="phone"
                        type="tel"
                        placeholder="Enter 10-digit mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel-national"
                        inputMode="numeric"
                        maxLength={14}
                        required
                        disabled={loading}
                    />

                    {role === "farmer" && (
                        <>
                            <label htmlFor="village">Village</label>

                            <input
                                id="village"
                                type="text"
                                placeholder="Enter your village"
                                value={village}
                                onChange={(e) => setVillage(e.target.value)}
                                maxLength={100}
                                required
                                disabled={loading}
                            />
                        </>
                    )}

                    {/* ADMIN AUTHORIZATION */}
                    {role === "admin" && (
                        <>
                            <label htmlFor="adminRegistrationCode">
                                Admin Registration Code
                            </label>

                            <input
                                id="adminRegistrationCode"
                                type="password"
                                placeholder="Enter admin registration code"
                                value={adminRegistrationCode}
                                onChange={(e) =>
                                    setAdminRegistrationCode(e.target.value)
                                }
                                autoComplete="off"
                                maxLength={128}
                                required
                                disabled={loading}
                            />

                            <p className="register-hint">
                                Admin accounts require an authorization code
                                provided by the system owner.
                            </p>
                        </>
                    )}

                    <label htmlFor="address">Address</label>

                    <input
                        id="address"
                        type="text"
                        placeholder="Enter your address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        autoComplete="street-address"
                        maxLength={255}
                        required
                        disabled={loading}
                    />

                    <label htmlFor="password">Password</label>

                    <div className="register-password">
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Create a strong password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={6}
                            maxLength={128}
                            required
                            disabled={loading}
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                            disabled={loading}
                        >
                            {showPassword ? "🙈" : "👁️"}
                        </button>
                    </div>

                    <p className="register-hint">
                        At least 6 characters, with uppercase, lowercase,
                        number and special character.
                    </p>

                    <label htmlFor="confirmPassword">
                        Confirm Password
                    </label>

                    <div className="register-password">
                        <input
                            id="confirmPassword"
                            type={
                                showConfirmPassword ? "text" : "password"
                            }
                            placeholder="Confirm your password"
                            value={confirmPassword}
                            onChange={(e) =>
                                setConfirmPassword(e.target.value)
                            }
                            autoComplete="new-password"
                            minLength={6}
                            maxLength={128}
                            required
                            disabled={loading}
                        />

                        <button
                            type="button"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            aria-label={
                                showConfirmPassword
                                    ? "Hide confirm password"
                                    : "Show confirm password"
                            }
                            disabled={loading}
                        >
                            {showConfirmPassword ? "🙈" : "👁️"}
                        </button>
                    </div>

                    <button
                        type="submit"
                        className="register-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Creating Account..."
                            : `Create ${
                                  role === "farmer"
                                      ? "Farmer"
                                      : role === "buyer"
                                      ? "Buyer"
                                      : "Admin"
                              } Account`}
                    </button>
                </form>

                <p className="already-account">
                    Already have an account?{" "}
                    <Link to="/login">Login</Link>
                </p>
            </div>
        </main>
    );
}

export default Register;
