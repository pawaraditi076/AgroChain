import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import "../styles/home.css";

function Home() {
    const navigate = useNavigate();

    return (
        <>
            <Navbar />

            {/* =========================================
                HERO
            ========================================= */}

            <section className="hero-section">

                <div className="hero-overlay"></div>

                <div className="hero-content">

                    <p className="hero-label">
                        🌱 SMART FARMER SUPPORT
                    </p>

                    <h1>
                        Grow Smarter,
                        <br />
                        <span>Earn Better</span>
                    </h1>

                    <p className="hero-description">
                        AI-powered farming guidance, direct crop
                        marketplace, and government services —
                        all in one platform built for farmers.
                    </p>

                    <div className="hero-buttons">

                        <Link
                            to="/register"
                            className="hero-primary-btn"
                        >
                            Get Started →
                        </Link>

                        <a
                            href="#services"
                            className="hero-secondary-btn"
                        >
                            Explore Services
                        </a>

                    </div>

                </div>

            </section>


            {/* =========================================
                ABOUT SMARTFARM
            ========================================= */}

            <section
                id="about"
                className="about-section"
            >

                <div className="about-container">

                    <div className="section-heading">

                        <span>
                            SMART FARMING PLATFORM
                        </span>

                        <h2>
                            One Platform.
                            <br />
                            Everything You Need to Farm Smarter.
                        </h2>

                        <p>
                            SmartFarm connects farmers, buyers,
                            AI-powered farming tools, and
                            government services in one simple
                            digital platform.
                        </p>

                    </div>


                    <div className="about-features">

                        <div className="about-feature">

                            <div className="feature-icon">
                                🌱
                            </div>

                            <h3>
                                Grow Better
                            </h3>

                            <p>
                                Get AI-based crop advice and
                                farming guidance to make better
                                decisions.
                            </p>

                        </div>


                        <div className="about-feature">

                            <div className="feature-icon">
                                🤝
                            </div>

                            <h3>
                                Connect Directly
                            </h3>

                            <p>
                                Connect farmers directly with
                                buyers through the crop marketplace.
                            </p>

                        </div>


                        <div className="about-feature">

                            <div className="feature-icon">
                                📱
                            </div>

                            <h3>
                                Manage Easily
                            </h3>

                            <p>
                                Manage crops, orders, services,
                                and farming information from one place.
                            </p>

                        </div>

                    </div>

                </div>

            </section>


            {/* =========================================
                SERVICES
            ========================================= */}

            <section
                id="services"
                className="services-section"
            >

                <div className="section-heading">

                    <span>
                        OUR SERVICES
                    </span>

                    <h2>
                        Everything Farmers Need
                    </h2>

                    <p>
                        Simple digital tools designed to help
                        farmers grow, sell, and manage their
                        farming activities.
                    </p>

                </div>


                <div className="service-grid">

                    {/* MARKETPLACE */}
                    <div
                        className="service-card"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                        title="Click to go to Login"
                    >
                        <div className="service-icon">
                            🛒
                        </div>
                        <h3>
                            Marketplace
                        </h3>
                        <p>
                            List crops, discover products,
                            and connect farmers directly with
                            buyers.
                        </p>
                        <Link to="/login" onClick={(e) => { e.stopPropagation(); }}>
                            Explore Marketplace →
                        </Link>
                    </div>

                    {/* Crop Recommendation */}
                    <div
                        className="service-card"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                        title="Click to go to Login"
                    >
                        <div className="service-icon">
                            🤖
                        </div>
                        <h3>
                            Crop Recommendation
                        </h3>
                        <p>
                            Get personalized crop recommendations
                            and farming guidance using AI.
                        </p>
                        <Link to="/login" onClick={(e) => { e.stopPropagation(); }}>
                            Get Crop Recommendation →
                        </Link>
                    </div>

                    {/* DISEASE DETECTION */}
                    <div
                        className="service-card"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                        title="Click to go to Login"
                    >
                        <div className="service-icon">
                            🌿
                        </div>
                        <h3>
                            Disease Detection
                        </h3>
                        <p>
                            Upload a crop image and get information
                            about possible crop diseases.
                        </p>
                        <Link to="/login" onClick={(e) => { e.stopPropagation(); }}>
                            Detect Disease →
                        </Link>
                    </div>

                    {/* GOVERNMENT SERVICES */}
                    <div
                        className="service-card"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                        title="Click to go to Login"
                    >
                        <div className="service-icon">
                            🏛️
                        </div>
                        <h3>
                            Government Services
                        </h3>
                        <p>
                            Find agricultural schemes, subsidies,
                            and useful government information.
                        </p>
                        <Link to="/login" onClick={(e) => { e.stopPropagation(); }}>
                            View Schemes →
                        </Link>
                    </div>

                </div>

            </section>


            {/* =========================================
                HOW IT WORKS
            ========================================= */}

            <section className="how-section">

                <div className="section-heading">

                    <span>
                        HOW SMARTFARM WORKS
                    </span>

                    <h2>
                        Start Farming Smarter in 3 Steps
                    </h2>

                </div>


                <div className="steps-grid">


                    <div className="step-card">

                        <div className="step-number">
                            01
                        </div>

                        <h3>
                            Create Your Account
                        </h3>

                        <p>
                            Register as a farmer or buyer and
                            create your SmartFarm account.
                        </p>

                    </div>


                    <div className="step-card">

                        <div className="step-number">
                            02
                        </div>

                        <h3>
                            Use Smart Tools
                        </h3>

                        <p>
                            Get AI farming advice, detect crop
                            diseases, and explore government services.
                        </p>

                    </div>


                    <div className="step-card">

                        <div className="step-number">
                            03
                        </div>

                        <h3>
                            Grow & Connect
                        </h3>

                        <p>
                            Sell your crops directly to buyers
                            and manage your farming activities.
                        </p>

                    </div>

                </div>

            </section>


            {/* =========================================
                CTA
            ========================================= */}

            <section className="cta-section">

                <div className="cta-content">

                    <span>
                        START YOUR SMART FARMING JOURNEY
                    </span>

                    <h2>
                        Ready to Farm Smarter?
                    </h2>

                    <p>
                        Join SmartFarm and bring all your
                        farming needs into one platform.
                    </p>

                </div>


                <Link
                    to="/register"
                    className="cta-button"
                >
                    Get Started →
                </Link>

            </section>

        </>
    );
}

export default Home;