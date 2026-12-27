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
import OrderDetails from "./pages/OrderDetails";
import AdminDashboard from "./pages/AdminDashboard";
import Notifications from "./pages/Notifications";
import ForgotPassword from "./pages/ForgotPassword";

import GovernmentServices from "./pages/GovernmentServices";
import GovernmentSchemeDetails from "./pages/GovernmentSchemeDetails";

import AdminFarmers from "./pages/AdminFarmers";
import AdminFarmerDetails from "./pages/AdminFarmerDetails";
import AdminBuyers from "./pages/AdminBuyers";
import AdminBuyerDetails from "./pages/AdminBuyerDetails";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminActivity from "./pages/AdminActivity";
import AdminGovernmentServices from "./pages/AdminGovernmentServices";
import AdminNotifications from "./pages/AdminNotifications";

import AdminAddGovernmentScheme from "./pages/AdminAddGovernmentScheme";
import AdminEditGovernmentScheme from "./pages/AdminEditGovernmentScheme";

import CropRecommendation from "./pages/CropRecommendation";
import DiseaseDetection from "./pages/DiseaseDetection";
import AdminCropListings from "./pages/AdminCropListings";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
    return (
        <Routes>
            {/* =========================
                PUBLIC ROUTES
            ========================= */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* =========================
                FARMER PROTECTED ROUTES
            ========================= */}
            <Route
                path="/farmer-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["farmer"]}>
                        <FarmerDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/farmer-notifications"
                element={
                    <ProtectedRoute allowedRoles={["farmer"]}>
                        <Notifications />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/farmer-profile"
                element={
                    <ProtectedRoute allowedRoles={["farmer"]}>
                        <Profile />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/CropRecommendation"
                element={
                    <ProtectedRoute allowedRoles={["farmer"]}>
                        <CropRecommendation />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/dd"
                element={
                    <ProtectedRoute allowedRoles={["farmer"]}>
                        <DiseaseDetection />
                    </ProtectedRoute>
                }
            />

            {/* Government Schemes for Farmers / All Authenticated */}
            <Route
                path="/government"
                element={
                    <ProtectedRoute allowedRoles={["farmer", "admin"]}>
                        <GovernmentServices />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/government/:id"
                element={
                    <ProtectedRoute allowedRoles={["farmer", "admin"]}>
                        <GovernmentSchemeDetails />
                    </ProtectedRoute>
                }
            />

            {/* =========================
                BUYER PROTECTED ROUTES
            ========================= */}
            <Route
                path="/buyer-dashboard"
                element={
                    <ProtectedRoute allowedRoles={["buyer"]}>
                        <BuyerDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/buyer-profile"
                element={
                    <ProtectedRoute allowedRoles={["buyer"]}>
                        <Profile />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/buyer-notifications"
                element={
                    <ProtectedRoute allowedRoles={["buyer"]}>
                        <Notifications />
                    </ProtectedRoute>
                }
            />

            {/* =========================
                SHARED ORDER DETAILS
            ========================= */}
            <Route
                path="/orders/:id"
                element={
                    <ProtectedRoute allowedRoles={["farmer", "buyer", "admin"]}>
                        <OrderDetails />
                    </ProtectedRoute>
                }
            />

            {/* =========================
                ADMIN PROTECTED ROUTES
            ========================= */}
            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin-profile"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <Profile />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/farmers"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminFarmers />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/farmers/:id"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminFarmerDetails />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/buyers"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminBuyers />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/buyers/:id"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminBuyerDetails />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/analytics"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminAnalytics />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/crops"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminCropListings />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/activity"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminActivity />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/government"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminGovernmentServices />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/government/add"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminAddGovernmentScheme />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/government/edit/:id"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminEditGovernmentScheme />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/notifications"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminNotifications />
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}

export default App;
