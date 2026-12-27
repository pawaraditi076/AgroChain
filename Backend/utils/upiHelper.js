const QRCode = require("qrcode");

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

/**
 * Validates a UPI Virtual Payment Address (VPA), e.g., farmer@okaxis.
 * Explicitly rejects bare mobile numbers without an @handle.
 */
function isValidUpiId(upiId) {
    if (typeof upiId !== "string") return false;
    const trimmed = upiId.trim();
    if (!trimmed || trimmed.length > 100) return false;
    return UPI_VPA_REGEX.test(trimmed);
}

function normalizeUpiId(upiId) {
    if (typeof upiId !== "string") return "";
    return upiId.trim();
}

function buildPaymentReference(orderId) {
    return `SF-ORD-${orderId}`;
}

/**
 * Builds an NPCI-compatible UPI deep-link URI using %20 space encoding
 * (compatible with GPay, PhonePe, Paytm, BHIM).
 */
function buildUpiPaymentUri({ upiId, farmerName, amount, orderId, paymentRef }) {
    const cleanUpiId = normalizeUpiId(upiId);
    if (!isValidUpiId(cleanUpiId)) {
        throw new Error("Farmer does not have a valid registered UPI ID.");
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Order amount must be positive to generate a UPI payment URI.");
    }

    const payeeName = String(farmerName || "SmartFarm Farmer").trim().slice(0, 60) || "SmartFarm Farmer";
    const formattedAmount = numericAmount.toFixed(2);
    const ref = String(paymentRef || buildPaymentReference(orderId)).trim();
    const note = `SmartFarm Order #${orderId}`;

    return (
        `upi://pay?pa=${encodeURIComponent(cleanUpiId)}` +
        `&pn=${encodeURIComponent(payeeName)}` +
        `&am=${formattedAmount}` +
        `&cu=INR` +
        `&tr=${encodeURIComponent(ref)}` +
        `&tn=${encodeURIComponent(note)}`
    );
}

async function generateUpiQrBuffer(upiUri) {
    return QRCode.toBuffer(upiUri, {
        type: "png",
        width: 280,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
            dark: "#0f172a",
            light: "#ffffff"
        }
    });
}

async function generateUpiQrDataUrl(upiUri) {
    return QRCode.toDataURL(upiUri, {
        type: "image/png",
        width: 280,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
            dark: "#0f172a",
            light: "#ffffff"
        }
    });
}

module.exports = {
    UPI_VPA_REGEX,
    isValidUpiId,
    normalizeUpiId,
    buildPaymentReference,
    buildUpiPaymentUri,
    generateUpiQrBuffer,
    generateUpiQrDataUrl
};
