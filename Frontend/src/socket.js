
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

export const socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
});

export const connectSocket = (token) => {
    if (!token) {
        console.warn("Socket connection skipped: JWT token missing");
        return;
    }

    // Avoid retaining a previous user's authentication.
    socket.auth = { token };

    if (socket.connected) {
        socket.disconnect();
    }

    socket.connect();
};

export const disconnectSocket = () => {
    if (socket.connected) {
        socket.disconnect();
    }

    socket.auth = {};
};
