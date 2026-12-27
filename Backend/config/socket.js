const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

let io;

function initSocket(server) {
    io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL || "http://localhost:5173",
            methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        },
    });

    // Authenticate every socket connection using the existing JWT.
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication token required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const userId =
                decoded.userId ??
                decoded.id ??
                decoded.user_id ??
                decoded.sub ??
                decoded.user?.id;

            if (userId == null) {
                return next(new Error("User ID missing from token"));
            }

            socket.data.userId = String(userId);

            next();
        } catch (error) {
            next(new Error("Invalid or expired authentication token"));
        }
    });

    io.on("connection", (socket) => {
        const userId = socket.data.userId;

        // Each user receives events in their own private room.
        socket.join(`user:${userId}`);

        console.log(`Socket connected: user ${userId}`);

        socket.emit("connected", {
            message: "SmartFarm real-time connection established",
        });

        socket.on("disconnect", (reason) => {
            console.log(`Socket disconnected: user ${userId}`, reason);
        });
    });

    return io;
}

function getIO() {
    if (!io) {
        throw new Error("Socket.IO has not been initialized");
    }

    return io;
}

module.exports = { initSocket, getIO };