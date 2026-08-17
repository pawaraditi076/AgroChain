import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

import "../styles/login.css";

function Login() {

    const navigate = useNavigate();

    const [role, setRole] = useState("farmer");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const handleLogin = async (e) => {

        e.preventDefault();

        setError("");

        if (!email || !password) {

            setError("Please enter email and password");

            return;
        }

        try {

            setLoading(true);

            const response = await API.post(
                "/users/login",
                {
                    email,
                    password
                }
            );

            console.log("Login Response:", response.data);

            if (response.data.success) {

                const user = response.data.user;

                // Check selected role

                if (user.role !== role) {

                    setError(
                        `This account is registered as ${user.role}. Please select ${user.role}.`
                    );

                    setLoading(false);

                    return;
                }

                // Save token

                localStorage.setItem(
                    "token",
                    response.data.token
                );

                // Save user

                localStorage.setItem(
                    "user",
                    JSON.stringify(user)
                );

                // Save farmer separately
                // for existing Marketplace code

                if (user.role === "farmer") {

                    localStorage.setItem(
                        "farmer",
                        JSON.stringify(user)
                    );

                }

                // Redirect according to role

                if (role === "farmer") {
                     navigate("/farmer-dashboard");
              }


                else if (user.role === "buyer") {

                    navigate("/buyer-dashboard");
                }

                else if (user.role === "admin") {

                    navigate("/admin");

                }

            }

        }

        catch (error) {

            console.log(
                "Login Error:",
                error
            );

            if (error.response) {

                setError(
                    error.response.data.message ||
                    "Login failed"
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

            <main className="login-page">

                <div className="login-card">

                    <div className="login-heading">

                        <span className="welcome-text">
                            WELCOME BACK
                        </span>

                        <h1>
                            Log in to SmartFarm
                        </h1>

                    </div>


                    {/* ROLE */}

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
                        >
                            👤 Admin
                        </button>

                    </div>


                    {/* ERROR */}

                    {error && (

                        <div className="login-error">
                            {error}
                        </div>

                    )}


                    {/* FORM */}

                    <form
                        className="login-form"
                        onSubmit={handleLogin}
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
                        />


                        <label>
                            Password
                        </label>

                        <div className="password-box">

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                            />

                            <button
                                type="button"
                                className="show-password"
                                onClick={() =>
                                    setShowPassword(
                                        !showPassword
                                    )
                                }
                            >
                                {showPassword
                                    ? "🙈"
                                    : "👁"}
                            </button>

                        </div>


                        <div className="forgot-password">

                            <a href="/forgot-password">
                                Forgot password?
                            </a>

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
                                }`
                            }

                        </button>

                    </form>


                    <p className="register-text">

                        Don't have an account?

                        <a href="/register">
                            Register
                        </a>

                    </p>

                </div>

            </main>
        </>
    );
}

export default Login;