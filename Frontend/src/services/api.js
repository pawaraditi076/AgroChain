import axios from "axios";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            const url = error.config?.url || "";
            // Do not redirect if user was already on login/register/google endpoints
            const isAuthEndpoint =
                url.includes("/login") ||
                url.includes("/register") ||
                url.includes("/forgot-password") ||
                url.includes("/google");

            if (!isAuthEndpoint) {
                console.warn("Session expired or token invalid. Redirecting to login...");
                localStorage.removeItem("token");
                localStorage.removeItem("user");

                if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
                    window.dispatchEvent(new CustomEvent("smartfarm:session-expired"));
                    window.location.href = "/login?expired=1";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default API;
