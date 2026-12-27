import { Navigate, useLocation } from "react-router-dom";

/**
 * ProtectedRoute: Enforces authentication and role-based access control.
 *
 * @param {Array<string>} allowedRoles - Allowed roles: ['farmer', 'buyer', 'admin']
 * @param {ReactNode} children - Component to render if authorized
 */
function ProtectedRoute({ allowedRoles = [], children }) {
    const location = useLocation();

    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    // 1. Not logged in
    if (!token || !storedUser) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    let user = null;
    try {
        user = JSON.parse(storedUser);
    } catch (e) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return <Navigate to="/login" replace />;
    }

    // 2. Token expiration check (JWT payload)
    try {
        const payloadBase64 = token.split(".")[1];
        if (payloadBase64) {
            const decoded = JSON.parse(atob(payloadBase64));
            if (decoded.exp && Date.now() >= decoded.exp * 1000) {
                console.warn("Session expired based on JWT timestamp.");
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                return <Navigate to="/login?expired=1" replace />;
            }
        }
    } catch (err) {
        // Continue if atob decoding is unsupported or token has different format
    }

    // 3. Role-based authorization check
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        console.warn(`Access forbidden for role '${user.role}' to route '${location.pathname}'.`);
        // Redirect to their assigned dashboard
        if (user.role === "farmer") return <Navigate to="/farmer-dashboard" replace />;
        if (user.role === "buyer") return <Navigate to="/buyer-dashboard" replace />;
        if (user.role === "admin") return <Navigate to="/admin" replace />;
        return <Navigate to="/" replace />;
    }

    return children;
}

export default ProtectedRoute;
