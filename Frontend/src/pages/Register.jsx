import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

import "../styles/register.css";

function Register() {

    const navigate = useNavigate();

    const [role, setRole] = useState("farmer");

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


    const handleRegister = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");


        // Check passwords

        if (password !== confirmPassword) {

            setError("Passwords do not match");

            return;
        }


        // Basic password validation

        if (password.length < 6) {

            setError(
                "Password must be at least 6 characters"
            );

            return;
        }


        try {

            setLoading(true);


            const response = await API.post(
                "/users/register",
                {
                    full_name: fullName,
                    email: email,
                    password: password,
                    phone: phone,
                    address: address,
                    village: role === "farmer"
                        ? village
                        : "",
                    role: role
                }
            );


            if (response.data.success) {

                setSuccess(
                    "Registration successful! Redirecting to login..."
                );


                // Clear form

                setFullName("");
                setEmail("");
                setPhone("");
                setVillage("");
                setAddress("");
                setPassword("");
                setConfirmPassword("");


                // Go to login

                setTimeout(() => {

                    navigate("/login");

                }, 1500);

            }

        }

        catch (error) {

            console.log(
                "Registration Error:",
                error
            );


            if (error.response) {

                setError(
                    error.response.data.message ||
                    "Registration failed"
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

            <main className="register-page">

                <div className="register-card">


                    {/* HEADING */}

                    <div className="register-heading">

                        <span className="register-label">
                            JOIN SMARTFARM
                        </span>

                        <h1>
                            Create Your Account
                        </h1>

                        <p>
                            Join SmartFarm and start your
                            smart farming journey.
                        </p>

                    </div>


                    {/* ROLE */}

                    <div className="register-role">

                        <label>
                            Register As
                        </label>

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
                            >
                                🛒 Buyer
                            </button>

                        </div>

                    </div>


                    {/* ERROR */}

                    {error && (

                        <div className="register-error">
                            {error}
                        </div>

                    )}


                    {/* SUCCESS */}

                    {success && (

                        <div className="register-success">
                            {success}
                        </div>

                    )}


                    {/* FORM */}

                    <form
                        className="register-form"
                        onSubmit={handleRegister}
                    >


                        {/* FULL NAME */}

                        <label>
                            Full Name
                        </label>

                        <input
                            type="text"
                            placeholder="Enter your full name"
                            value={fullName}
                            onChange={(e) =>
                                setFullName(e.target.value)
                            }
                            required
                        />


                        {/* EMAIL */}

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


                        {/* PHONE */}

                        <label>
                            Phone Number
                        </label>

                        <input
                            type="tel"
                            placeholder="Enter your phone number"
                            value={phone}
                            onChange={(e) =>
                                setPhone(e.target.value)
                            }
                            required
                        />


                        {/* FARMER */}

                        {role === "farmer" && (

                            <>
                                <label>
                                    Village
                                </label>

                                <input
                                    type="text"
                                    placeholder="Enter your village"
                                    value={village}
                                    onChange={(e) =>
                                        setVillage(e.target.value)
                                    }
                                    required
                                />
                            </>

                        )}


                        {/* BUYER */}

                        {role === "buyer" && (

                            <>
                                <label>
                                    Address
                                </label>

                                <input
                                    type="text"
                                    placeholder="Enter your address"
                                    value={address}
                                    onChange={(e) =>
                                        setAddress(e.target.value)
                                    }
                                    required
                                />
                            </>

                        )}


                        {/* ADDRESS FOR FARMER */}

                        {role === "farmer" && (

                            <>
                                <label>
                                    Address
                                </label>

                                <input
                                    type="text"
                                    placeholder="Enter your address"
                                    value={address}
                                    onChange={(e) =>
                                        setAddress(e.target.value)
                                    }
                                    required
                                />
                            </>

                        )}


                        {/* PASSWORD */}

                        <label>
                            Password
                        </label>

                        <div className="register-password">

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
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
                                {showPassword
                                    ? "🙈"
                                    : "👁"}
                            </button>

                        </div>


                        {/* CONFIRM PASSWORD */}

                        <label>
                            Confirm Password
                        </label>

                        <div className="register-password">

                            <input
                                type={
                                    showConfirmPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Confirm your password"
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
                                {showConfirmPassword
                                    ? "🙈"
                                    : "👁"}
                            </button>

                        </div>


                        {/* REGISTER */}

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
                                        : "Buyer"
                                } Account`
                            }

                        </button>

                    </form>


                    {/* LOGIN */}

                    <p className="already-account">

                        Already have an account?

                        <a href="/login">
                            Login
                        </a>

                    </p>

                </div>

            </main>
        </>
    );
}

export default Register;