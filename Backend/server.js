const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");

// Load environment variables before importing other modules
require("dotenv").config({
    path: path.resolve(__dirname, ".env")
});

const db = require("./config/db");
const { initSocket } = require("./config/socket");
const { verifyEmailConnection } = require("./services/emailService");

const cropRoutes = require("./routes/cropRoutes");
const farmerRoutes = require("./routes/farmerRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const userRoutes = require("./routes/userRoutes");
const marketplaceRoutes = require("./routes/marketplaceRoutes");
const profileRoutes = require("./routes/profileRoutes");
const orderRoutes = require("./routes/orderRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const ratingRoutes = require("./routes/ratingRoutes");
const governmentRoutes = require("./routes/government");
const addressRoutes = require("./routes/address");
const adminRoutes = require("./routes/admin");
const cropRecommendationRoutes = require("./routes/cropRecommendationRoutes");
const diseaseRoutes = require("./routes/diseaseRoutes");
const emailTestRoutes = require("./routes/emailTestRoutes");

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SmartFarm API routes
app.use("/api/farmer", farmerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/government", governmentRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/crop-recommendation", cropRecommendationRoutes);
app.use("/api/disease", diseaseRoutes);
app.use("/api/email", emailTestRoutes);

// Static uploads folder
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// Default API route
app.get("/", (req, res) => {
    res.send("SmartFarm Marketplace API Running...");
});

// Server port
const PORT = process.env.PORT || 5000;

// Start server
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log("Socket.IO server initialized");
    verifyEmailConnection().catch(() => {
        console.warn("⚠️ Email notifications will fail until Gmail SMTP credentials in Backend/.env are valid.");
    });
});