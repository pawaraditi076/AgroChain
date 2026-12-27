const https = require("https");

// Indian PIN prefix mapping to primary states
const PIN_PREFIX_STATE_MAP = {
    "11": ["Delhi"],
    "12": ["Haryana"],
    "13": ["Haryana"],
    "14": ["Punjab"],
    "15": ["Punjab"],
    "16": ["Chandigarh", "Punjab"],
    "17": ["Himachal Pradesh"],
    "18": ["Jammu and Kashmir"],
    "19": ["Jammu and Kashmir"],
    "20": ["Uttar Pradesh"],
    "21": ["Uttar Pradesh"],
    "22": ["Uttar Pradesh"],
    "23": ["Uttar Pradesh"],
    "24": ["Uttar Pradesh", "Uttarakhand"],
    "25": ["Uttar Pradesh"],
    "26": ["Uttar Pradesh", "Uttarakhand"],
    "27": ["Uttar Pradesh"],
    "28": ["Uttar Pradesh"],
    "30": ["Rajasthan"],
    "31": ["Rajasthan"],
    "32": ["Rajasthan"],
    "33": ["Rajasthan"],
    "34": ["Rajasthan"],
    "36": ["Gujarat"],
    "37": ["Gujarat"],
    "38": ["Gujarat"],
    "39": ["Gujarat"],
    "40": ["Maharashtra", "Goa"],
    "41": ["Maharashtra"],
    "42": ["Maharashtra"],
    "43": ["Maharashtra"],
    "44": ["Maharashtra"],
    "45": ["Madhya Pradesh"],
    "46": ["Madhya Pradesh"],
    "47": ["Madhya Pradesh"],
    "48": ["Madhya Pradesh"],
    "49": ["Chhattisgarh"],
    "50": ["Telangana"],
    "51": ["Andhra Pradesh"],
    "52": ["Andhra Pradesh"],
    "53": ["Andhra Pradesh"],
    "56": ["Karnataka"],
    "57": ["Karnataka"],
    "58": ["Karnataka"],
    "59": ["Karnataka"],
    "60": ["Tamil Nadu"],
    "61": ["Tamil Nadu"],
    "62": ["Tamil Nadu"],
    "63": ["Tamil Nadu"],
    "64": ["Tamil Nadu"],
    "67": ["Kerala"],
    "68": ["Kerala"],
    "69": ["Kerala"],
    "70": ["West Bengal"],
    "71": ["West Bengal"],
    "72": ["West Bengal"],
    "73": ["West Bengal"],
    "74": ["West Bengal"],
    "75": ["Odisha"],
    "76": ["Odisha"],
    "77": ["Odisha"],
    "78": ["Assam"],
    "79": ["Meghalaya", "Mizoram", "Manipur", "Nagaland", "Tripura", "Arunachal Pradesh"],
    "80": ["Bihar"],
    "81": ["Bihar", "Jharkhand"],
    "82": ["Jharkhand"],
    "83": ["Jharkhand"],
    "84": ["Bihar"],
    "85": ["Bihar"]
};

function normalizeText(text) {
    if (!text) return "";
    return String(text).toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Look up postal information for an Indian PIN code via India Post API
 */
function fetchPostalPincode(pincode) {
    return new Promise((resolve) => {
        const url = `https://api.postalpincode.in/pincode/${pincode}`;
        const req = https.get(url, { headers: { "User-Agent": "SmartFarm/1.0" }, timeout: 4000 }, (res) => {
            let data = "";
            res.on("data", chunk => data += chunk);
            res.on("end", () => {
                try {
                    const parsed = JSON.parse(data);
                    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].Status === "Success") {
                        const offices = parsed[0].PostOffice || [];
                        const districts = Array.from(new Set(offices.map(o => o.District).filter(Boolean)));
                        const states = Array.from(new Set(offices.map(o => o.State).filter(Boolean)));
                        resolve({
                            success: true,
                            districts,
                            states,
                            officialDistrict: districts[0] || "",
                            officialState: states[0] || ""
                        });
                    } else {
                        resolve({ success: false, reason: "invalid_pincode" });
                    }
                } catch (e) {
                    resolve({ success: false, reason: "parse_error" });
                }
            });
        });

        req.on("error", () => resolve({ success: false, reason: "network_error" }));
        req.on("timeout", () => {
            req.destroy();
            resolve({ success: false, reason: "timeout" });
        });
    });
}

/**
 * Validates an Indian address with state, district, and PIN code verification.
 */
async function validateIndianAddress({ delivery_state, delivery_district, delivery_pincode }) {
    const pinStr = String(delivery_pincode || "").trim();
    const stateStr = String(delivery_state || "").trim();
    const districtStr = String(delivery_district || "").trim();

    // 1. PIN format check: 6 digits, first digit 1-9
    if (!/^[1-9][0-9]{5}$/.test(pinStr)) {
        return {
            valid: false,
            message: "Invalid Indian PIN code. Must be exactly 6 digits and start with digits 1-9."
        };
    }

    if (!stateStr) {
        return { valid: false, message: "State is required." };
    }
    if (!districtStr) {
        return { valid: false, message: "District is required." };
    }

    // 2. Query official postal records
    const postal = await fetchPostalPincode(pinStr);

    if (postal.success) {
        const normState = normalizeText(stateStr);
        const normDistrict = normalizeText(districtStr);

        const stateMatches = postal.states.some(s => {
            const normS = normalizeText(s);
            return normS === normState || normS.includes(normState) || normState.includes(normS);
        });

        const districtMatches = postal.districts.some(d => {
            const normD = normalizeText(d);
            return normD === normDistrict || normD.includes(normDistrict) || normDistrict.includes(normD);
        });

        if (!stateMatches) {
            return {
                valid: false,
                officialState: postal.officialState,
                officialDistrict: postal.officialDistrict,
                message: `Address validation failed: PIN code ${pinStr} is registered in ${postal.officialState}, not in ${stateStr}. Please verify your selected State.`
            };
        }

        if (!districtMatches) {
            return {
                valid: false,
                officialState: postal.officialState,
                officialDistrict: postal.officialDistrict,
                message: `Address validation failed: PIN code ${pinStr} belongs to ${postal.districts.join(" / ")}, ${postal.officialState}. It does not match the entered District (${districtStr}).`
            };
        }

        return {
            valid: true,
            officialState: postal.officialState,
            officialDistrict: postal.officialDistrict
        };
    }

    if (postal.reason === "invalid_pincode") {
        return {
            valid: false,
            message: `Invalid Indian PIN code ${pinStr}. No recognized Indian Post Office found for this PIN code.`
        };
    }

    // Fallback prefix check when offline or external API times out
    const prefix = pinStr.slice(0, 2);
    const mappedStates = PIN_PREFIX_STATE_MAP[prefix];
    if (mappedStates) {
        const normState = normalizeText(stateStr);
        const matchesPrefix = mappedStates.some(s => {
            const normS = normalizeText(s);
            return normS === normState || normS.includes(normState) || normState.includes(normS);
        });

        if (!matchesPrefix) {
            return {
                valid: false,
                message: `Address validation failed: PIN code ${pinStr} belongs to ${mappedStates.join(" / ")}, not ${stateStr}.`
            };
        }
    }

    return { valid: true };
}

module.exports = {
    validateIndianAddress,
    fetchPostalPincode
};
