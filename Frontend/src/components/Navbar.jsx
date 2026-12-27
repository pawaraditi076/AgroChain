import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import { FaSeedling, FaUserCircle, FaBars, FaTimes } from "react-icons/fa";

import { useToast } from "./ToastProvider";

import "../styles/navbar.css";
import CropRecommendation from './../pages/CropRecommendation';


function Navbar() {

    const navigate = useNavigate();
    const location = useLocation();

    const { success } = useToast();

    const [menuOpen, setMenuOpen] = useState(false);


    // ==========================================
    // GET LOGGED-IN USER
    // ==========================================

    const token = localStorage.getItem("token");

    let user = null;

    try {

        user = JSON.parse(
            localStorage.getItem("user")
        );

    } catch {

        user = null;

    }


    const isLoggedIn =
        !!token && !!user;

    const role = user?.role;


    // ==========================================
    // ACTIVE LINK
    // ==========================================

    const isActive = (path) => {

        return location.pathname === path;

    };


    // ==========================================
    // CLOSE MOBILE MENU
    // ==========================================

    const closeMenu = () => {

        setMenuOpen(false);

    };


    // ==========================================
    // LOGOUT
    // ==========================================

    const handleLogout = () => {

        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("farmer");

        setMenuOpen(false);

        success("Logout successful!");

        navigate("/");

    };


    // ==========================================
    // DASHBOARD
    // ==========================================

   // ==========================================
// DASHBOARD / PROFILE
// ==========================================

const handleDashboard = () => {

    closeMenu();

    console.log("Dashboard clicked");
    console.log("Current role:", role);

    if (role === "farmer") {

        navigate("/farmer-profile");

    }

    else if (role === "buyer") {

        navigate("/buyer-profile");

    }

    else if (role === "admin") {

        navigate("/admin-profile");

    }

    else {

        console.log("Unknown user role:", role);
        navigate("/login");

    }

};

    return (

        <nav className="navbar">


            {/* =================================
                LOGO
            ================================= */}

            <Link
                to="/"
                className="logo"
                onClick={closeMenu}
            >

                <FaSeedling className="logo-icon" />

                <span>
                    SmartFarm
                </span>

            </Link>


            {/* =================================
                MOBILE MENU
            ================================= */}

            <button
                className="mobile-menu-btn"
                onClick={() =>
                    setMenuOpen(!menuOpen)
                }
            >

                {menuOpen
                    ? <FaTimes />
                    : <FaBars />
                }

            </button>


            {/* =================================
                NAVIGATION
            ================================= */}

            <div
                className={
                    menuOpen
                        ? "nav-container open"
                        : "nav-container"
                }
            >


                <ul className="nav-links">


                    {/* =================================
                        LOGGED OUT
                    ================================= */}

                    {!isLoggedIn && (

                        <>

                            {/* HOME */}

                            <li>

                                <Link
                                    to="/"
                                    className={
                                        isActive("/")
                                            ? "active"
                                            : ""
                                    }
                                    onClick={closeMenu}
                                >
                                    Home
                                </Link>

                            </li>


                            {/* ABOUT */}

                            <li>

                                <Link
                                    to="/"
                                    onClick={(e) => {

                                        e.preventDefault();

                                        closeMenu();

                                        navigate("/");

                                        setTimeout(() => {

                                            document
                                                .getElementById("about")
                                                ?.scrollIntoView({
                                                    behavior:
                                                        "smooth"
                                                });

                                        }, 100);

                                    }}
                                >
                                    About
                                </Link>

                            </li>


                            {/* LOGIN */}

                            <li>

                                <Link
                                    to="/login"
                                    onClick={closeMenu}
                                >
                                    Login
                                </Link>

                            </li>


                            {/* GET STARTED */}

                            <li>

                                <Link
                                    to="/register"
                                    className="get-started"
                                    onClick={closeMenu}
                                >
                                    Get Started
                                </Link>

                            </li>

                        </>

                    )}


                    {/* =================================
                        FARMER
                    ================================= */}

                    {isLoggedIn &&
                        role === "farmer" && (

                            <>


                                {/* HOME */}

                                <li>

                                    <Link
                                        to="/"
                                        className={
                                            isActive("/")
                                                ? "active"
                                                : ""
                                        }
                                        onClick={closeMenu}
                                    >
                                        Home
                                    </Link>

                                </li>


                                {/* MARKETPLACE */}

                                <li>

                                    <Link
                                        to="/farmer-dashboard"
                                        className={
                                            isActive(
                                                "/farmer-dashboard"
                                            )
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                        Marketplace
                                    </Link>

                                </li>


                                {/* GOVERNMENT */}

                                <li>

                                    <Link
                                        to="/government"
                                        className={
                                            isActive(
                                                "/government"
                                            )
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                        Government Services
                                    </Link>

                                </li>


                                {/* CropRecommendation */}

                                <li>

                                    <Link
                                        to="/CropRecommendation"
                                        className={
                                            isActive(
                                                "/CropRecommendation"
                                            )
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                       Crop Recommendation
                                    </Link>

                                </li>


                                {/* DISEASE */}

                                <li>

                                    <Link
                                        to="/dd"
                                        className={
                                            isActive("/dd")
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                        Disease Detection
                                    </Link>

                                </li>

                            </>

                        )}


                    {/* =================================
                        BUYER
                    ================================= */}

                    {isLoggedIn &&
                        role === "buyer" && (

                            <>


                                {/* HOME */}

                                <li>

                                    <Link
                                        to="/"
                                        className={
                                            isActive("/")
                                                ? "active"
                                                : ""
                                        }
                                        onClick={closeMenu}
                                    >
                                        Home
                                    </Link>

                                </li>


                                {/* MARKETPLACE */}

                                <li>

                                    <Link
                                        to="/buyer-dashboard"
                                        className={
                                            isActive(
                                                "/buyer-dashboard"
                                            )
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                        Marketplace
                                    </Link>

                                </li>

                            </>

                        )}


                    {/* =================================
                        ADMIN
                    ================================= */}

                    {isLoggedIn &&
                        role === "admin" && (

                            <>


                                {/* HOME */}

                                <li>

                                    <Link
                                        to="/"
                                        className={
                                            isActive("/")
                                                ? "active"
                                                : ""
                                        }
                                        onClick={closeMenu}
                                    >
                                        Home
                                    </Link>

                                </li>


                                {/* PLATFORM ANALYTICS */}

                                <li>

                                    <Link
                                        to="/admin"
                                        className={
                                            isActive("/admin")
                                                ? "active"
                                                : ""
                                        }
                                        onClick={
                                            closeMenu
                                        }
                                    >
                                        Platform Analytics
                                    </Link>

                                </li>

                            </>

                        )}

                </ul>


                {/* =================================
                    LOGGED-IN BUTTONS
                ================================= */}

                {isLoggedIn && (

                    <div className="dashboard-area">


                        {/* DASHBOARD */}

                        <button
                            type="button"
                            className={
                                "dashboard-btn " +
                                (
                                    isActive(
                                        role === "farmer"
                                            ? "/farmer-profile"
                                            : role === "buyer"
                                                ? "/buyer-profile"
                                             : role === "admin"
                                                    ? "/admin-profile"
                                                    : ""
                                    )
                                        ? "active"
                                        : ""
                                )
                            }
                            onClick={
                                handleDashboard
                            }
                        >

                            <FaUserCircle />

                            Dashboard

                        </button>


                        {/* LOGOUT */}

                        <button
                            className="navbar-logout"
                            onClick={
                                handleLogout
                            }
                        >
                            Logout
                        </button>

                    </div>

                )}

            </div>

        </nav>

    );

}


export default Navbar;