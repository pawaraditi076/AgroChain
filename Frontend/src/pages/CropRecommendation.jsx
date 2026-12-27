import { useEffect, useState } from "react";
import { FaLeaf, FaCloudSun, FaSeedling, FaHistory, FaMapMarkerAlt, FaTag, FaStore } from "react-icons/fa";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { validateDecimalDigits } from "../utils/cropImageValidator";
import "../styles/cropRecommendation.css";

// Comprehensive mapping of Indian States to their respective Districts
export const INDIAN_STATES_AND_DISTRICTS = {
    "Maharashtra": [
        "Ahmednagar", "Akola", "Amravati", "Chhatrapati Sambhajinagar", "Beed", "Bhandara",
        "Buldhana", "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon",
        "Jalna", "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
        "Nandurbar", "Nashik", "Dharashiv", "Palghar", "Parbhani", "Pune", "Raigad",
        "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha",
        "Washim", "Yavatmal"
    ],
    "Karnataka": [
        "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar",
        "Chamarajanagar", "Chikkaballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
        "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu",
        "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga",
        "Tumakuru", "Udupi", "Uttara Kannada", "Vijayapura", "Yadgir"
    ],
    "Gujarat": [
        "Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha", "Bharuch", "Bhavnagar",
        "Botad", "Chhota Udaipur", "Dahod", "Dang", "Devbhoomi Dwarka", "Gandhinagar",
        "Gir Somnath", "Jamnagar", "Junagadh", "Kutch", "Kheda", "Mahisagar", "Mehsana",
        "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan", "Porbandar", "Rajkot",
        "Sabarkantha", "Surat", "Surendranagar", "Tapi", "Vadodara", "Valsad"
    ],
    "Punjab": [
        "Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib", "Fazilka",
        "Ferozepur", "Gurdaspur", "Hoshiarpur", "Jalandhar", "Kapurthala", "Ludhiana",
        "Mansa", "Moga", "Muktsar", "Pathankot", "Patiala", "Rupnagar", "SAS Nagar",
        "Sangrur", "Shaheed Bhagat Singh Nagar", "Tarn Taran"
    ],
    "Uttar Pradesh": [
        "Agra", "Aligarh", "Prayagraj", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya",
        "Ayodhya", "Azamgarh", "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda",
        "Barabanki", "Bareilly", "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr",
        "Chandauli", "Chitrakoot", "Deoria", "Etah", "Etawah", "Farrukhabad", "Fatehpur",
        "Firozabad", "Gautam Buddha Nagar", "Ghaziabad", "Ghazipur", "Gonda", "Gorakhpur",
        "Jhansi", "Kanpur Nagar", "Lucknow", "Mathura", "Meerut", "Moradabad", "Muzaffarnagar",
        "Saharanpur", "Varanasi"
    ],
    "Madhya Pradesh": [
        "Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar", "Dewas", "Satna",
        "Ratlam", "Rewa", "Katni", "Singrauli", "Burhanpur", "Khandwa", "Morena", "Bhind",
        "Chhindwara", "Guna", "Shivpuri", "Vidisha", "Chhatarpur", "Damoh", "Mandsaur"
    ],
    "Rajasthan": [
        "Ajmer", "Alwar", "Bikaner", "Barmer", "Bharatpur", "Bhilwara", "Bikaner", "Chittorgarh",
        "Churu", "Dausa", "Dholpur", "Dungarpur", "Hanumangarh", "Jaipur", "Jaisalmer",
        "Jalore", "Jhalawar", "Jhunjhunu", "Jodhpur", "Kota", "Nagaur", "Pali", "Sikar",
        "Sirohi", "Sri Ganganagar", "Tonk", "Udaipur"
    ],
    "Tamil Nadu": [
        "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul", "Erode", "Kanchipuram",
        "Kanyakumari", "Karur", "Madurai", "Nagapattinam", "Namakkal", "Salem", "Thanjavur",
        "The Nilgiris", "Tiruchirappalli", "Tirunelveli", "Tiruvallur", "Vellore", "Villupuram"
    ],
    "Andhra Pradesh": [
        "Anantapur", "Chittoor", "East Godavari", "Guntur", "Krishna", "Kurnool", "Prakasam",
        "Srikakulam", "Sri Potti Sriramulu Nellore", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa"
    ],
    "Telangana": [
        "Adilabad", "Bhadradri Kothagudem", "Hyderabad", "Jagtial", "Jangaon", "Karimnagar",
        "Khammam", "Mahabubnagar", "Medak", "Nalgonda", "Nizamabad", "Rangareddy", "Siddipet",
        "Suryapet", "Warangal Rural", "Warangal Urban"
    ],
    "Kerala": [
        "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam",
        "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad"
    ]
};

const initialForm = {
    state: "",
    district: "",
    season: "",
    land_area: "",
    soil_type: "",
    nitrogen: "",
    phosphorus: "",
    potassium: "",
    ph: "",
    soil_moisture: "",
    temperature: "",
    humidity: "",
    rainfall: "",
    sunlight_exposure: "",
    wind_speed: "",
    organic_matter: "",
    irrigation_frequency: ""
};

const PDF_PARAM_LABELS = [
    { key: "nitrogen", label: "Nitrogen (N)" },
    { key: "phosphorus", label: "Phosphorus (P)" },
    { key: "potassium", label: "Potassium (K)" },
    { key: "ph", label: "Soil pH" },
    { key: "soil_moisture", label: "Soil Moisture" },
    { key: "temperature", label: "Temperature" },
    { key: "humidity", label: "Humidity" },
    { key: "rainfall", label: "Rainfall" },
    { key: "state", label: "State" },
    { key: "district", label: "District" },
    { key: "season", label: "Season" },
    { key: "land_area", label: "Land Area" },
    { key: "soil_type", label: "Soil Type" }
];

const soilNames = { 1: "Sandy", 2: "Loamy", 3: "Clay" };

const findStateForDistrict = (districtName) => {
    if (!districtName) return "";
    const target = String(districtName).trim().toLowerCase();
    for (const [stateName, districts] of Object.entries(INDIAN_STATES_AND_DISTRICTS)) {
        if (districts.some(d => d.toLowerCase() === target)) {
            return stateName;
        }
    }
    return "";
};

const formatExtractedNumber = (val) => {
    if (val === null || val === undefined || val === "") return "";
    const num = Number(val);
    if (!Number.isFinite(num)) return "";
    return String(Number(num.toFixed(3)));
};

const toValidPercentage = (value) => {
    if (value === null || value === undefined || value === "" || typeof value === "boolean") return null;
    const num = Number(value);
    return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : null;
};

const getDisplayPercentage = (item) => {
    if (!item || typeof item !== "object") return null;
    return toValidPercentage(item.suitability) ?? toValidPercentage(item.confidence);
};

const getSortedTopRecommendations = (recommendations) => {
    if (!Array.isArray(recommendations)) return [];
    return recommendations
        .filter((item) => item && typeof item.crop === "string" && item.crop.trim() !== "" && getDisplayPercentage(item) !== null)
        .map((item) => {
            const displayPct = getDisplayPercentage(item);
            const confPct = toValidPercentage(item.confidence) ?? displayPct;
            return {
                ...item,
                crop: item.crop.trim(),
                _displayPct: displayPct,
                _confPct: confPct
            };
        })
        .sort((a, b) => {
            if (b._displayPct !== a._displayPct) return b._displayPct - a._displayPct;
            if (b._confPct !== a._confPct) return b._confPct - a._confPct;
            return a.crop.localeCompare(b.crop);
        })
        .slice(0, 5);
};

function CropRecommendation() {
    const [form, setForm] = useState(initialForm);
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [weatherLoading, setWeatherLoading] = useState(false);
    const [reportLoading, setReportLoading] = useState(false);
    const [reportMessage, setReportMessage] = useState("");
    const [reportWarnings, setReportWarnings] = useState([]);
    const [error, setError] = useState("");

    // Districts for the currently selected state
    const currentDistricts = INDIAN_STATES_AND_DISTRICTS[form.state] || [];

    const handleStateChange = (e) => {
        const nextState = e.target.value;
        const availableDistricts = INDIAN_STATES_AND_DISTRICTS[nextState] || [];
        setForm(prev => ({
            ...prev,
            state: nextState,
            district: availableDistricts[0] || ""
        }));
    };

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const loadHistory = async () => {
        try {
            const res = await API.get("/crop-recommendation/history");
            if (res.data.success) setHistory(res.data.data || []);
        } catch (e) {
            console.error("Load recommendation history error:", e);
        }
    };

    useEffect(() => { loadHistory(); }, []);

    const uploadSoilReport = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setReportLoading(true);
        setReportMessage("");
        setReportWarnings([]);
        setError("");
        try {
            const body = new FormData();
            body.append("file", file);
            const response = await API.post("/crop-recommendation/extract-report", body, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            const data = response.data || {};
            if (!data.success) {
                throw new Error(data.message || "Could not read the soil report.");
            }

            const values = data.extracted || {};

            // Resolve canonical State & District cleanly
            let resolvedState = "";
            if (values.state) {
                const matchedState = Object.keys(INDIAN_STATES_AND_DISTRICTS).find(
                    st => st.toLowerCase() === String(values.state).trim().toLowerCase()
                );
                if (matchedState) resolvedState = matchedState;
            }

            let resolvedDistrict = "";
            if (values.district) {
                const targetDistrict = String(values.district).trim().toLowerCase();
                if (resolvedState) {
                    const matched = INDIAN_STATES_AND_DISTRICTS[resolvedState]?.find(
                        d => d.toLowerCase() === targetDistrict
                    );
                    if (matched) resolvedDistrict = matched;
                } else {
                    const inferredState = findStateForDistrict(values.district);
                    if (inferredState) {
                        resolvedState = inferredState;
                        resolvedDistrict = INDIAN_STATES_AND_DISTRICTS[inferredState].find(
                            d => d.toLowerCase() === targetDistrict
                        ) || "";
                    }
                }
            }

            const validSeasons = ["Kharif", "Rabi", "Zaid", "Year-round"];
            const resolvedSeason = values.season
                ? (validSeasons.find(s => s.toLowerCase() === String(values.season).trim().toLowerCase()) || "")
                : "";

            const resolvedSoilType =
                values.soil_type && ["1", "2", "3"].includes(String(values.soil_type))
                    ? String(values.soil_type)
                    : "";

            // Fill extracted values and leave missing parameters strictly empty
            setForm(prev => ({
                ...prev,
                state: resolvedState,
                district: resolvedDistrict,
                season: resolvedSeason,
                land_area: formatExtractedNumber(values.land_area),
                soil_type: resolvedSoilType,
                nitrogen: formatExtractedNumber(values.nitrogen),
                phosphorus: formatExtractedNumber(values.phosphorus),
                potassium: formatExtractedNumber(values.potassium),
                ph: formatExtractedNumber(values.ph),
                soil_moisture: formatExtractedNumber(values.soil_moisture),
                temperature: formatExtractedNumber(values.temperature),
                humidity: formatExtractedNumber(values.humidity),
                rainfall: formatExtractedNumber(values.rainfall),
                organic_matter: formatExtractedNumber(values.organic_matter)
            }));

            const normalizedForSummary = {
                ...values,
                state: resolvedState || null,
                district: resolvedDistrict || null,
                season: resolvedSeason || null,
                soil_type: resolvedSoilType || null
            };
            const extractedList = PDF_PARAM_LABELS
                .filter(p => normalizedForSummary[p.key] !== null && normalizedForSummary[p.key] !== undefined && normalizedForSummary[p.key] !== "")
                .map(p => p.label);
            const missingList = PDF_PARAM_LABELS
                .filter(p => normalizedForSummary[p.key] === null || normalizedForSummary[p.key] === undefined || normalizedForSummary[p.key] === "")
                .map(p => p.label);

            setReportMessage(
                `Processed ${file.name}. Extracted (${extractedList.length}): ${extractedList.length ? extractedList.join(", ") : "None"}.`
            );
            setReportWarnings(
                missingList.length
                    ? [`Missing (${missingList.length}): ${missingList.join(", ")}. Missing fields were left empty — please enter them manually or click Fetch Live Weather before recommending.`]
                    : []
            );
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Could not extract soil report. You can manually enter soil test parameters below.";
            setError(msg);
        } finally {
            setReportLoading(false);
            e.target.value = "";
        }
    };

    const fetchWeather = async () => {
        if (!form.district.trim()) {
            setError("Select your state and district first to fetch live weather.");
            return;
        }
        setWeatherLoading(true);
        setError("");
        try {
            // Geocode district within India and match the state
            const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(form.district)}&count=10&language=en&format=json`;
            const geoRes = await fetch(geoUrl);
            const g = await geoRes.json();

            let match = null;
            if (g.results && g.results.length > 0) {
                const inResults = g.results.filter(r => r.country_code === "IN" || r.country === "India");
                match = inResults.find(r => r.admin1 && r.admin1.toLowerCase().includes(form.state.toLowerCase()))
                    || inResults[0]
                    || g.results[0];
            }

            if (!match) {
                // Secondary attempt with district + state combined
                const fallbackGeo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(form.district + " " + form.state)}&count=5&language=en&format=json`);
                const fg = await fallbackGeo.json();
                match = fg.results?.[0];
            }

            if (!match) {
                throw new Error(`Geographical coordinates not found for district "${form.district}" in ${form.state}. Please verify your location or enter environmental values manually.`);
            }

            const { latitude, longitude } = match;
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=precipitation_sum,sunshine_duration&timezone=auto&forecast_days=7`;
            const weatherRes = await fetch(weatherUrl);
            if (!weatherRes.ok) {
                throw new Error(`Live weather service returned status ${weatherRes.status}. Please enter weather parameters manually.`);
            }
            const w = await weatherRes.json();

            if (!w.current || w.current.temperature_2m === undefined || w.current.temperature_2m === null) {
                throw new Error("Live weather service did not return temperature data. Please enter values manually.");
            }

            const liveTemp = Number(w.current.temperature_2m);
            const liveHumidity = Number(w.current.relative_humidity_2m ?? 0);
            const liveWindSpeed = Number(w.current.wind_speed_10m ?? 0);

            // 7-day cumulative rainfall (mm)
            const rainList = w.daily?.precipitation_sum || [];
            const rain7 = rainList.reduce((acc, val) => acc + (Number(val) || 0), 0);

            // Sunlight exposure (hours/day): daily sunshine duration in seconds divided by 3600
            const sunshineList = w.daily?.sunshine_duration || [];
            let avgSunlightHours = 8.0;
            if (sunshineList.length > 0) {
                const totalSeconds = sunshineList.reduce((acc, val) => acc + (Number(val) || 0), 0);
                avgSunlightHours = totalSeconds / (sunshineList.length * 3600);
            }

            setForm(prev => ({
                ...prev,
                temperature: String(liveTemp.toFixed(2)),
                humidity: String(liveHumidity.toFixed(2)),
                rainfall: String(Number(rain7).toFixed(2)),
                wind_speed: String(liveWindSpeed.toFixed(2)),
                sunlight_exposure: String(avgSunlightHours.toFixed(2))
            }));

            setReportMessage(`Live weather for ${match.name || form.district}, ${match.admin1 || form.state} loaded: Temp: ${liveTemp.toFixed(1)}°C, Humidity: ${liveHumidity}%, 7-Day Rain: ${rain7.toFixed(1)}mm, Wind: ${liveWindSpeed.toFixed(1)} km/h, Sunlight: ${avgSunlightHours.toFixed(1)} hrs/day.`);
        } catch (e) {
            setError(e.message || "Could not fetch live weather. Please check your internet or enter values manually.");
        } finally {
            setWeatherLoading(false);
        }
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.state || !form.district) {
            setError("Please select your State and District before submitting.");
            return;
        }

        if (!form.soil_type) {
            setError("Please select your Soil Type before submitting.");
            return;
        }

        // Validate required numeric fields (must be filled, within bounds, max 3 decimal places)
        const requiredNumericFields = [
            { key: "nitrogen", name: "Nitrogen (N)", min: 0, max: 300 },
            { key: "phosphorus", name: "Phosphorus (P)", min: 0, max: 300 },
            { key: "potassium", name: "Potassium (K)", min: 0, max: 400 },
            { key: "soil_moisture", name: "Soil Moisture", min: 0, max: 100 },
            { key: "temperature", name: "Temperature", min: -10, max: 60, allowNegative: true },
            { key: "humidity", name: "Humidity", min: 0, max: 100 },
            { key: "rainfall", name: "Rainfall", min: 0, max: 2000 }
        ];

        for (const f of requiredNumericFields) {
            const val = form[f.key];
            const strVal = val === null || val === undefined ? "" : String(val).trim();
            const num = Number(strVal);
            if (strVal === "" || isNaN(num)) {
                setError(`Please enter a valid number for ${f.name}.`);
                return;
            }
            if (num < f.min || num > f.max) {
                setError(`${f.name} must be between ${f.min} and ${f.max}.`);
                return;
            }
            const validDec = f.allowNegative
                ? /^-?\d+(\.\d{1,3})?$/.test(strVal)
                : validateDecimalDigits(strVal, 3);
            if (!validDec) {
                setError(`${f.name} can have at most 3 digits after the decimal point (e.g. 12.345).`);
                return;
            }
        }

        // Soil pH actual and valid range check (standard agricultural 3.5 to 9.5; scientific 0 to 14)
        const phStr = form.ph === null || form.ph === undefined ? "" : String(form.ph).trim();
        const phNum = Number(phStr);
        if (phStr === "" || isNaN(phNum)) {
            setError("Please enter a valid soil pH value.");
            return;
        }
        if (phNum < 0 || phNum > 14) {
            setError("Soil pH must be within the valid scientific scale of 0.0 to 14.0.");
            return;
        }
        if (phNum < 3.5 || phNum > 9.5) {
            setError(`Entered Soil pH (${phNum}) is outside the standard agricultural plant-growth range (3.5 - 9.5). Soil would be excessively acidic or alkaline for crop production.`);
            return;
        }
        if (!validateDecimalDigits(phStr, 3)) {
            setError("Soil pH can have at most 3 digits after the decimal point (e.g. 6.550).");
            return;
        }

        // Validate optional numeric fields only if user or weather/report provided them
        const optionalNumericFields = [
            { key: "sunlight_exposure", name: "Sunlight Exposure", min: 0, max: 24 },
            { key: "wind_speed", name: "Wind Speed", min: 0, max: 200 },
            { key: "organic_matter", name: "Organic Matter", min: 0, max: 100 },
            { key: "irrigation_frequency", name: "Irrigation Frequency", min: 0, max: 50 }
        ];
        for (const f of optionalNumericFields) {
            const val = form[f.key];
            const strVal = val === null || val === undefined ? "" : String(val).trim();
            if (strVal === "") continue;
            const num = Number(strVal);
            if (isNaN(num) || num < f.min || num > f.max) {
                setError(`${f.name} must be between ${f.min} and ${f.max}.`);
                return;
            }
            if (!validateDecimalDigits(strVal, 3)) {
                setError(`${f.name} can have at most 3 digits after the decimal point.`);
                return;
            }
        }

        if (form.land_area !== "" && (!validateDecimalDigits(form.land_area, 3) || Number(form.land_area) <= 0)) {
            setError("Land area must be greater than zero and allow at most 3 digits after the decimal point.");
            return;
        }

        setLoading(true);
        setResult(null);
        try {
            const res = await API.post("/crop-recommendation/predict", form);
            if (res.data.success) {
                setResult(res.data);
                await loadHistory();
            } else {
                setError(res.data.message || "Prediction failed.");
            }
        } catch (e) {
            setError(e.response?.data?.message || "Could not generate crop recommendation. Please ensure ML service is running.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar />
            <main className="crop-rec-page">
                <section className="crop-rec-header">
                    <div>
                        <p className="crop-rec-label"><FaLeaf /> SMART FARM AI AGENT</p>
                        <h1>AI-Based Crop Recommendation</h1>
                        <p>Analyze soil nutrients, live district weather, and market factors to discover the top 5 most profitable crops with accuracy scores.</p>
                    </div>
                    <div className="crop-rec-header-icon"><FaSeedling /></div>
                </section>

                <form className="crop-rec-form" onSubmit={submit}>
                    {/* SECTION 1: FIELD LOCATION */}
                    <div className="form-section">
                        <div className="section-title">
                            <FaMapMarkerAlt />
                            <div>
                                <h2>Location & Field Information</h2>
                                <p>Select your Indian state to see its corresponding districts and fetch live weather.</p>
                            </div>
                        </div>
                        <div className="form-grid">
                            <label>
                                State *
                                <select name="state" value={form.state} onChange={handleStateChange} required>
                                    <option value="">-- Select State --</option>
                                    {Object.keys(INDIAN_STATES_AND_DISTRICTS).map(st => (
                                        <option key={st} value={st}>{st}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                District * {form.state ? `(Filtered for ${form.state})` : ""}
                                <select name="district" value={form.district} onChange={change} required>
                                    <option value="">-- Select District --</option>
                                    {currentDistricts.map(dst => (
                                        <option key={dst} value={dst}>{dst}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Season
                                <select name="season" value={form.season} onChange={change}>
                                    <option value="">-- Select Season --</option>
                                    <option value="Kharif">Kharif</option>
                                    <option value="Rabi">Rabi</option>
                                    <option value="Zaid">Zaid</option>
                                    <option value="Year-round">Year-round</option>
                                </select>
                            </label>
                            <label>
                                Land Area (Acres)
                                <input
                                    type="number"
                                    step="0.001"
                                    min="0.01"
                                    name="land_area"
                                    value={form.land_area}
                                    onChange={change}
                                    placeholder="e.g. 2.500"
                                />
                            </label>
                        </div>
                    </div>

                    {/* SECTION 2: OCR SOIL TEST REPORT */}
                    <div className="form-section">
                        <div className="section-title">
                            <FaLeaf />
                            <div>
                                <h2>Upload Soil Test Report (OCR AI)</h2>
                                <p>Accepts PDF or images. Automatically extracts available soil, weather, and location parameters.</p>
                            </div>
                        </div>
                        <label style={{ display: "block", marginTop: 12 }}>
                            Select Soil Test Report (PDF, JPG, PNG)
                            <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.bmp,.webp"
                                onChange={uploadSoilReport}
                                disabled={reportLoading}
                            />
                        </label>
                        {reportLoading && <p role="status" style={{ color: "#2563eb", marginTop: 8 }}>Extracting values using OCR AI Agent...</p>}
                        {reportMessage && <p role="status" style={{ color: "#217a39", marginTop: 8 }}>{reportMessage}</p>}
                        {reportWarnings.map((warning, i) => <p key={i} style={{ color: "#8a5a00", marginTop: 6 }}>{warning}</p>)}
                    </div>

                    {/* SECTION 3: SOIL PARAMETERS */}
                    <div className="form-section">
                        <div className="section-title">
                            <FaLeaf />
                            <div>
                                <h2>Soil Nutrient Analysis & pH Range</h2>
                                <p>Negative values are not allowed. Max 3 digits after decimal point.</p>
                            </div>
                        </div>
                        <div className="form-grid">
                            <label>
                                Nitrogen (N: 0-300 ppm) *
                                <input type="number" step="0.001" min="0" max="300" name="nitrogen" value={form.nitrogen} onChange={change} placeholder="e.g. 90" required />
                            </label>
                            <label>
                                Phosphorus (P: 0-300 ppm) *
                                <input type="number" step="0.001" min="0" max="300" name="phosphorus" value={form.phosphorus} onChange={change} placeholder="e.g. 42" required />
                            </label>
                            <label>
                                Potassium (K: 0-400 ppm) *
                                <input type="number" step="0.001" min="0" max="400" name="potassium" value={form.potassium} onChange={change} placeholder="e.g. 43" required />
                            </label>
                            <label>
                                Soil pH (Valid Range: 3.5 - 9.5) *
                                <input type="number" step="0.001" min="3.5" max="9.5" name="ph" value={form.ph} onChange={change} placeholder="e.g. 6.500" required />
                            </label>
                            <label>
                                Soil Moisture (0-100%) *
                                <input type="number" step="0.001" min="0" max="100" name="soil_moisture" value={form.soil_moisture} onChange={change} placeholder="e.g. 45" required />
                            </label>
                            <label>
                                Soil Type *
                                <select name="soil_type" value={form.soil_type} onChange={change} required>
                                    <option value="">-- Select Soil Type --</option>
                                    <option value="1">Sandy</option>
                                    <option value="2">Loamy</option>
                                    <option value="3">Clay</option>
                                </select>
                            </label>
                            <label>
                                Organic Matter (%)
                                <input type="number" step="0.001" min="0" name="organic_matter" value={form.organic_matter} onChange={change} placeholder="e.g. 3.2" />
                            </label>
                            <label>
                                Irrigation (Times/Week)
                                <input type="number" step="1" min="0" name="irrigation_frequency" value={form.irrigation_frequency} onChange={change} placeholder="e.g. 3" />
                            </label>
                        </div>
                    </div>

                    {/* SECTION 4: WEATHER PARAMETERS */}
                    <div className="form-section">
                        <div className="section-title">
                            <FaCloudSun />
                            <div>
                                <h2>Live Weather for {form.district || "Selected District"}{form.state ? `, ${form.state}` : ""}</h2>
                                <p>Click to fetch live satellite & meteorological data for your selected district.</p>
                            </div>
                        </div>
                        <div className="weather-actions">
                            <button type="button" className="secondary-btn" onClick={fetchWeather} disabled={weatherLoading}>
                                {weatherLoading ? "Fetching District Weather..." : `Fetch Live Weather for ${form.district || "Selected District"}`}
                            </button>
                            <span>Live temperature, humidity, and rainfall fetched from Open-Meteo.</span>
                        </div>
                        <div className="form-grid">
                            <label>
                                Temperature (°C) *
                                <input type="number" step="0.001" name="temperature" value={form.temperature} onChange={change} placeholder="e.g. 26.5" required />
                            </label>
                            <label>
                                Humidity (%) *
                                <input type="number" step="0.001" min="0" max="100" name="humidity" value={form.humidity} onChange={change} placeholder="e.g. 75" required />
                            </label>
                            <label>
                                7-Day Rainfall (mm) *
                                <input type="number" step="0.001" min="0" name="rainfall" value={form.rainfall} onChange={change} placeholder="e.g. 120" required />
                            </label>
                            <label>
                                Sunlight (hrs/day)
                                <input type="number" step="0.1" min="0" max="24" name="sunlight_exposure" value={form.sunlight_exposure} onChange={change} placeholder="e.g. 7.5" />
                            </label>
                            <label>
                                Wind Speed (km/h)
                                <input type="number" step="0.1" min="0" name="wind_speed" value={form.wind_speed} onChange={change} placeholder="e.g. 10" />
                            </label>
                        </div>
                    </div>

                    {error && <div className="crop-rec-error" style={{ color: "#dc2626", background: "#fee2e2", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontWeight: "500" }}>{error}</div>}
                    <button className="recommend-btn" disabled={loading}>
                        {loading ? "AI Agent is Analyzing Field, Soil & Market Data..." : "Recommend Top 5 Suitable Crops"}
                    </button>
                </form>

                {/* RESULTS: TOP 5 CROPS */}
                {(() => {
                    const topRecommendations = getSortedTopRecommendations(result?.recommendations);
                    if (!topRecommendations.length) return null;
                    return (
                    <section className="result-section">
                        <div className="result-heading">
                            <div>
                                <p className="crop-rec-label">AI RECOMMENDATION REPORT</p>
                                <h2>Top 5 Suitable Crops for {form.district}, {form.state}</h2>
                                <p>{result.prediction_quality ? `${result.prediction_quality}. ` : ""}Ranked from highest to lowest suitability percentage with calibrated model confidence and marketplace prices.</p>
                            </div>
                            <span>Model: {result.model_version || "SF24-CalRF-v3"}</span>
                        </div>
                        <div className="recommendation-grid">
                            {topRecommendations.map((item, i) => (
                                <article className="recommendation-card" key={item.crop}>
                                    <div className="rank">#{i + 1} Best Match</div>
                                    <div className="crop-symbol"><FaSeedling /></div>
                                    <h3>{item.crop}</h3>
                                    <div className="confidence" style={{ fontSize: "1.05rem", fontWeight: "bold", color: "#16a34a" }}>
                                        {item._displayPct.toFixed(2)}% Agronomic Suitability
                                    </div>
                                    <div className="confidence-bar">
                                        <span style={{ width: `${Math.min(100, item._displayPct)}%` }} />
                                    </div>
                                    <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "#475569", marginTop: "6px" }}>
                                        Model Confidence: {item._confPct.toFixed(2)}%
                                    </div>

                                    {/* Market and Availability Info */}
                                    <div style={{ marginTop: "12px", padding: "10px", background: "#f8fafc", borderRadius: "6px", fontSize: "0.88rem" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#0f766e", fontWeight: "600", marginBottom: "4px" }}>
                                            <FaTag /> Mandi/Market Price: {item.market_price || "Market Rate"}
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#475569" }}>
                                            <FaStore /> {item.availability || "Available on SmartFarm Marketplace"}
                                        </div>
                                    </div>

                                    <p style={{ marginTop: "10px", fontSize: "0.85rem", color: "#64748b" }}>{item.explanation}</p>
                                    <div className="crop-meta" style={{ marginTop: "12px" }}>
                                        <span>Soil: {soilNames[form.soil_type] || "Suitable"}</span>
                                        <span>Season: {form.season}</span>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                    );
                })()}

                {/* HISTORY */}
                <section className="history-section">
                    <div className="result-heading">
                        <div>
                            <p className="crop-rec-label"><FaHistory /> FARMER HISTORY</p>
                            <h2>Previous Recommendations</h2>
                        </div>
                    </div>
                    {!history.length ? (
                        <p className="empty-history">No recommendations saved yet.</p>
                    ) : (
                        <div className="history-list">
                            {history.map(row => (
                                <div className="history-row" key={row.recommendation_id}>
                                    <div>
                                        <strong>{row.recommended_crops?.[0]?.crop || "Recommendation"}</strong>
                                        <small>{row.district || ""} • {row.season || ""} • {new Date(row.created_at).toLocaleString()}</small>
                                    </div>
                                    <span>{row.recommended_crops?.[0]?.suitability ?? row.recommended_crops?.[0]?.confidence ?? "-"}% Suitability ({row.recommended_crops?.[0]?.confidence ?? "-"}% Conf.)</span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </>
    );
}

export default CropRecommendation;
