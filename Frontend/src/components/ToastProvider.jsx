
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState
} from "react";

import "../styles/toast.css";
import { socket } from "../socket";

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) =>
            prev.filter((toast) => toast.id !== id)
        );
    }, []);

    const showToast = useCallback(
        (message, type = "success", duration = 3000) => {
            const id =
                Date.now() + Math.random();

            setToasts((prev) => [
                ...prev,
                {
                    id,
                    message,
                    type,
                },
            ]);

            if (duration > 0) {
                setTimeout(() => {
                    removeToast(id);
                }, duration);
            }

            return id;
        },
        [removeToast]
    );

    const success = useCallback(
        (message, duration = 3000) => {
            return showToast(
                message,
                "success",
                duration
            );
        },
        [showToast]
    );

    const error = useCallback(
        (message, duration = 4000) => {
            return showToast(
                message,
                "error",
                duration
            );
        },
        [showToast]
    );

    const warning = useCallback(
        (message, duration = 3500) => {
            return showToast(
                message,
                "warning",
                duration
            );
        },
        [showToast]
    );

    const info = useCallback(
        (message, duration = 5000) => {
            return showToast(
                message,
                "info",
                duration
            );
        },
        [showToast]
    );

    // ==========================================
    // REAL-TIME SOCKET.IO NOTIFICATIONS
    // ==========================================

    useEffect(() => {
        const handleNewNotification = (notification) => {
            if (!notification) {
                return;
            }

            const title =
                notification.title || "New Notification";

            const message =
                notification.message || "";

            // Display the incoming notification.
            info(
                message
                    ? `${title}: ${message}`
                    : title,
                5000
            );

            console.log(
                "Real-time notification received:",
                notification
            );
        };

        // Listen for notifications from the backend.
        socket.on(
            "notification:new",
            handleNewNotification
        );

        // Remove this exact listener on cleanup.
        return () => {
            socket.off(
                "notification:new",
                handleNewNotification
            );
        };
    }, [info]);

    return (
        <ToastContext.Provider
            value={{
                showToast,
                success,
                error,
                warning,
                info,
                removeToast,
            }}
        >
            {children}

            <div className="toast-container">
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`toast toast-${toast.type}`}
                        role="alert"
                    >
                        <div className="toast-icon">
                            {toast.type === "success" && "✓"}
                            {toast.type === "error" && "✕"}
                            {toast.type === "warning" && "⚠"}
                            {toast.type === "info" && "ℹ"}
                        </div>

                        <div className="toast-message">
                            {toast.message}
                        </div>

                        <button
                            className="toast-close"
                            onClick={() =>
                                removeToast(toast.id)
                            }
                            aria-label="Close notification"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error(
            "useToast must be used inside ToastProvider"
        );
    }

    return context;
};

export default ToastProvider;
