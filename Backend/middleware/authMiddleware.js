const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authorization token is required"
            });
        }

        const parts = authHeader.split(" ");

        if (parts.length !== 2 || parts[0] !== "Bearer") {
            return res.status(401).json({
                success: false,
                message: "Invalid authorization format"
            });
        }

        const token = parts[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();
    } catch (error) {
        console.error("Authentication Error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Session expired or invalid authentication token. Please sign in again."
        });
    }
};

/**
 * Role-based access control middleware
 * @param  {...string} allowedRoles - 'farmer', 'buyer', 'admin'
 */
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Forbidden: Access restricted to ${allowedRoles.join(", ")}. Your role is '${req.user?.role || "unauthorized"}'.`
            });
        }
        next();
    };
};

verifyToken.verifyToken = verifyToken;
verifyToken.authorizeRoles = authorizeRoles;

module.exports = verifyToken;
