const validateRegistration = (data) => {
    const {
        full_name,
        email,
        password,
        phone,
        address,
        village,
        role,
    } = data;

    if (
        typeof full_name !== "string" ||
        typeof password !== "string" ||
        typeof phone !== "string" ||
        typeof address !== "string" ||
        typeof role !== "string" ||
        (email != null && typeof email !== "string")
    ) {
        return "Please provide valid registration details.";
    }

    const name = full_name.trim();
    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";
    const mobile = phone.replace(/[\s-]/g, "");

    if (name.length < 2 || name.length > 100) {
        return "Full name must contain 2 to 100 characters.";
    }

    if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(name)) {
        return "Enter a valid full name.";
    }

    if (
        normalizedEmail !== "" &&
        (
            normalizedEmail.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)
        )
    ) {
        return "Enter a valid email address.";
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
        return "Enter a valid 10-digit Indian mobile number.";
    }

    if (address.trim().length < 3 || address.trim().length > 255) {
        return "Address must contain 3 to 255 characters.";
    }

    if (role === "farmer") {
        if (typeof village !== "string" || !village.trim()) {
            return "Village is required for farmers.";
        }

        if (village.trim().length > 100) {
            return "Village cannot exceed 100 characters.";
        }
    }

    if (!["farmer", "buyer"].includes(role)) {
        return "Only Farmer and Buyer can register publicly.";
    }

    if (password.length < 6 || password.length > 128) {
        return "Password must contain 6 to 128 characters.";
    }

    if (!/[A-Z]/.test(password)) {
        return "Password must contain an uppercase letter.";
    }

    if (!/[a-z]/.test(password)) {
        return "Password must contain a lowercase letter.";
    }

    if (!/\d/.test(password)) {
        return "Password must contain a number.";
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
        return "Password must contain a special character.";
    }

    return null;
};

module.exports = { validateRegistration };