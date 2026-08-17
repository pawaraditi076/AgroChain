import {
    Routes,
    Route
} from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

import FarmerDashboard from "./pages/FarmerDashboard";
import BuyerDashboard from "./pages/BuyerDashboard";

import Profile from "./pages/Profile";

import AdminDashboard from "./pages/AdminDashboard";
import ForgotPassword from "./pages/ForgotPassword";


function App() {

    return (

        <Routes>

            {/* =========================
                HOME
            ========================= */}

            <Route
                path="/"
                element={<Home />}
            />


            {/* =========================
                AUTH
            ========================= */}

            <Route
                path="/login"
                element={<Login />}
            />

            <Route
                path="/register"
                element={<Register />}
            />


            {/* =========================
                FARMER
            ========================= */}

            <Route
                path="/farmer-dashboard"
                element={<FarmerDashboard />}
            />

            <Route
                path="/farmer-profile"
                element={<Profile />}
            />


            {/* =========================
                BUYER
            ========================= */}

            <Route
                path="/buyer-dashboard"
                element={<BuyerDashboard />}
            />

            <Route
                path="/buyer-profile"
                element={<Profile />}
            />


            {/* =========================
                ADMIN
            ========================= */}

            <Route
                path="/admin"
                element={<AdminDashboard />}
            />
            <Route
                path="/forgot-password"
                element={<ForgotPassword/>}
            />

        </Routes>

    );

}


export default App;