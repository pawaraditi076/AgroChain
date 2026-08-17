const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const cropRoutes = require("./routes/cropRoutes");
const farmerRoutes = require("./routes/farmerRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const userRoutes = require("./routes/userRoutes");
const profileRoutes =require("./routes/profileRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/farmer", farmerRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", cdprofileRoutes);

app.get("/", (req, res) => {
    res.send("SmartFarm Marketplace API Running...");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});