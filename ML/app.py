from pathlib import Path
import io
import json
import re
import shutil
import subprocess

import math
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parent
MODEL_DIR = BASE / "model"
MODEL_PATH = MODEL_DIR / "crop_recommendation_rf.joblib"
META_PATH = MODEL_DIR / "metadata.json"
PROFILES_PATH = MODEL_DIR / "crop_profiles.json"
MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_PDF_PAGES = 20
MAX_IMAGE_PIXELS = 25_000_000

# Tesseract can be configured with TESSERACT_EXE or discovered on PATH.
try:
    import os
    import pytesseract

    configured_tesseract = os.environ.get("TESSERACT_EXE")
    discovered_tesseract = shutil.which("tesseract")
    COMMON_TESSERACT_PATHS = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        os.path.expanduser(r"~\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"),
        "/usr/bin/tesseract",
        "/usr/local/bin/tesseract"
    ]

    if configured_tesseract and os.path.exists(configured_tesseract):
        pytesseract.pytesseract.tesseract_cmd = configured_tesseract
    elif discovered_tesseract:
        pytesseract.pytesseract.tesseract_cmd = discovered_tesseract
    else:
        for p in COMMON_TESSERACT_PATHS:
            if os.path.exists(p):
                pytesseract.pytesseract.tesseract_cmd = p
                break
except ImportError:
    pytesseract = None

app = FastAPI(title="SmartFarm Crop Recommendation ML Service", version="3.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
model = None
meta = None
crop_profiles = None

# Validated agronomic group preferences for the 6 auxiliary soil & field management inputs
HIGH_WATER_CROPS = {"rice", "jute", "banana", "papaya", "coconut"}
MODERATE_WATER_CROPS = {"maize", "cotton", "coffee", "mango", "apple", "orange", "grapes", "pomegranate"}
DRYLAND_CROPS = {"chickpea", "kidneybeans", "pigeonpeas", "mothbeans", "mungbean", "blackgram", "lentil", "watermelon", "muskmelon"}
WIND_SENSITIVE_CROPS = {"banana", "papaya", "coconut", "mango", "apple"}

FEATURE_LABELS = {
    "N": "Nitrogen",
    "P": "Phosphorus",
    "K": "Potassium",
    "temperature": "Temperature",
    "humidity": "Humidity",
    "ph": "Soil pH",
    "rainfall": "Rainfall",
}


class Prediction(BaseModel):
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    temperature: float
    humidity: float = Field(..., ge=0, le=100)
    ph: float = Field(..., ge=0, le=14)
    rainfall: float = Field(..., ge=0)
    soil_moisture: float = 20
    soil_type: float = 2
    sunlight_exposure: float = 7
    wind_speed: float = 10
    organic_matter: float = 3
    irrigation_frequency: float = 3


@app.on_event("startup")
def load_model():
    global model, meta, crop_profiles
    if not MODEL_PATH.exists() or not META_PATH.exists():
        # Keep the API available for soil-report extraction even if model files are missing.
        model = None
        meta = None
        crop_profiles = None
        return
    model = joblib.load(MODEL_PATH)
    meta = json.loads(META_PATH.read_text(encoding="utf-8"))
    if PROFILES_PATH.exists():
        crop_profiles = json.loads(PROFILES_PATH.read_text(encoding="utf-8"))
    else:
        crop_profiles = None


def _band_score(val, low, high, scale):
    if low <= val <= high:
        return 1.0
    dist = (low - val) if val < low else (val - high)
    return float(math.exp(-0.5 * (dist / max(scale, 1e-3)) ** 2))


def compute_agronomic_suitability(crop_name, values):
    """
    Compute an independent 0-100% agronomic suitability score for a single crop
    using dataset-learned requirement bands (N, P, K, temperature, humidity, pH, rainfall)
    and validated soil/field management compatibility (soil_moisture, soil_type,
    sunlight_exposure, wind_speed, organic_matter, irrigation_frequency).
    """
    if not crop_profiles or crop_name not in crop_profiles.get("crops", {}):
        return 50.0, [], []

    weights = crop_profiles.get("feature_weights", {})
    prof = crop_profiles["crops"][crop_name]

    core_weighted = 0.0
    core_total_w = 0.0
    matched_factors = []
    gap_factors = []

    for feat, p in prof.items():
        w = float(weights.get(feat, 1.0 / max(len(prof), 1)))
        val = float(values[feat])
        if p["q25"] <= val <= p["q75"]:
            s = 1.0
        elif p["q10"] <= val <= p["q90"]:
            if val < p["q25"]:
                denom = max(p["q25"] - p["q10"], 1e-6)
                s = 0.88 + 0.12 * (val - p["q10"]) / denom
            else:
                denom = max(p["q90"] - p["q75"], 1e-6)
                s = 0.88 + 0.12 * (p["q90"] - val) / denom
        else:
            dist = (p["q10"] - val) if val < p["q10"] else (val - p["q90"])
            s = 0.88 * float(math.exp(-0.5 * (dist / (1.5 * max(p["spread"], 1e-3))) ** 2))

        if s >= 0.85:
            matched_factors.append(FEATURE_LABELS.get(feat, feat))
        elif s < 0.60:
            gap_factors.append(FEATURE_LABELS.get(feat, feat))

        core_weighted += w * s
        core_total_w += w

    core_score = (core_weighted / core_total_w) if core_total_w > 0 else 0.5

    # Auxiliary 6 soil & field management parameters (15% total weight)
    moist = float(values["soil_moisture"])
    soil_type = int(round(float(values["soil_type"])))
    sunlight = float(values["sunlight_exposure"])
    wind = float(values["wind_speed"])
    om = float(values["organic_matter"])
    irrig = float(values["irrigation_frequency"])

    if crop_name in HIGH_WATER_CROPS:
        moist_s = _band_score(moist, 22.0, 85.0, 15.0)
        soil_s = {1: 0.70, 2: 0.95, 3: 1.00}.get(soil_type, 0.85)
        irrig_s = _band_score(irrig, 3.0, 7.0, 2.0)
    elif crop_name in DRYLAND_CROPS:
        moist_s = _band_score(moist, 10.0, 50.0, 18.0)
        soil_s = {1: 0.95, 2: 1.00, 3: 0.78}.get(soil_type, 0.85)
        irrig_s = _band_score(irrig, 1.0, 4.0, 2.0)
    else:
        moist_s = _band_score(moist, 15.0, 65.0, 18.0)
        soil_s = {1: 0.82, 2: 1.00, 3: 0.88}.get(soil_type, 0.85)
        irrig_s = _band_score(irrig, 2.0, 6.0, 2.0)

    sunlight_s = _band_score(sunlight, 5.5, 11.5, 3.0)
    wind_s = _band_score(wind, 0.0, 18.0 if crop_name in WIND_SENSITIVE_CROPS else 25.0, 12.0)
    om_s = _band_score(om, 2.0, 9.0, 2.5)

    aux_score = (moist_s + soil_s + sunlight_s + wind_s + om_s + irrig_s) / 6.0
    combined = 0.85 * core_score + 0.15 * aux_score
    return round(max(0.0, min(100.0, combined * 100.0)), 2), matched_factors, gap_factors


def build_crop_explanation(crop_name, confidence, suitability, matched_factors, gap_factors):
    parts = []
    if matched_factors:
        parts.append(f"Strong match on {', '.join(matched_factors[:4])}.")
    if gap_factors:
        parts.append(f"Moderate gap on {', '.join(gap_factors[:2])} relative to optimal crop range.")
    parts.append(
        f"Agronomic suitability: {suitability:.1f}% | Calibrated model confidence across 22 crops: {confidence:.1f}%."
    )
    return " ".join(parts)


@app.get("/")
def root():
    return {"service": "SmartFarm Crop Recommendation", "docs": "/docs"}


@app.get("/health")
def health():
    return {
        "status": "ok" if model is not None else "model_not_loaded",
        "model_loaded": model is not None,
        "version": meta.get("version") if meta else None,
        "features": meta.get("features", []) if meta else [],
    }


@app.post("/predict")
def predict(p: Prediction):
    if model is None or meta is None:
        raise HTTPException(status_code=503, detail="ML model is not loaded. Check model files in ML/model.")
    values = {
        "N": p.nitrogen,
        "P": p.phosphorus,
        "K": p.potassium,
        "temperature": p.temperature,
        "humidity": p.humidity,
        "ph": p.ph,
        "rainfall": p.rainfall,
        "soil_moisture": p.soil_moisture,
        "soil_type": p.soil_type,
        "sunlight_exposure": p.sunlight_exposure,
        "wind_speed": p.wind_speed,
        "organic_matter": p.organic_matter,
        "irrigation_frequency": p.irrigation_frequency,
    }
    try:
        row = pd.DataFrame([{f: values[f] for f in meta["features"]}])
        probs = model.predict_proba(row)[0]
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Prediction failed: {exc}")

    scored_classes = []
    for class_id, crop_name in enumerate(meta["classes"]):
        raw_prob = float(probs[class_id]) if math.isfinite(float(probs[class_id])) else 0.0
        confidence = round(max(0.0, min(100.0, raw_prob * 100.0)), 2)
        suitability, matched_factors, gap_factors = compute_agronomic_suitability(crop_name, values)
        if not crop_profiles or not math.isfinite(suitability):
            suitability = confidence
        suitability = round(max(0.0, min(100.0, float(suitability))), 2)
        scored_classes.append({
            "crop": crop_name,
            "confidence": confidence,
            "suitability": suitability,
            "explanation": build_crop_explanation(crop_name, confidence, suitability, matched_factors, gap_factors),
        })

    # Sort descending by the primary displayed recommendation percentage (agronomic suitability),
    # breaking ties by calibrated model confidence descending and crop name ascending.
    scored_classes.sort(key=lambda item: (-item["suitability"], -item["confidence"], item["crop"]))
    recommendations = scored_classes[:5]

    top_conf = max((item["confidence"] for item in recommendations), default=0.0)
    top_suit = recommendations[0]["suitability"] if recommendations else 0.0
    if top_conf >= 75:
        quality = "High model confidence"
    elif top_conf >= 50:
        quality = "Moderate model confidence"
    elif top_suit >= 75:
        quality = "Shared model probability across overlapping crops — verify suitability & field factors"
    else:
        quality = "Uncertain prediction — inputs lie outside typical crop ranges"

    return {
        "recommendations": recommendations,
        "model_version": meta.get("version", "SF24-CalRF-v3"),
        "prediction_quality": quality,
        "confidence_note": (
            "Model confidence is a calibrated probability across 22 mutually exclusive crop classes (summing to 100%). "
            "Agronomic suitability (0-100%) independently measures how closely all 13 soil, weather, and management inputs "
            "match each crop's validated requirements."
        ),
    }

# -------- Soil report text extraction and parsing --------
INDIAN_STATES_AND_DISTRICTS = {
    "Maharashtra": [
        "Ahmednagar", "Akola", "Amravati", "Chhatrapati Sambhajinagar", "Beed", "Bhandara",
        "Buldhana", "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon",
        "Jalna", "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
        "Nandurbar", "Nashik", "Dharashiv", "Palghar", "Parbhani", "Pune", "Raigad",
        "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha",
        "Washim", "Yavatmal",
    ],
    "Karnataka": [
        "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar",
        "Chamarajanagar", "Chikkaballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
        "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu",
        "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga",
        "Tumakuru", "Udupi", "Uttara Kannada", "Vijayapura", "Yadgir",
    ],
    "Gujarat": [
        "Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha", "Bharuch", "Bhavnagar",
        "Botad", "Chhota Udaipur", "Dahod", "Dang", "Devbhoomi Dwarka", "Gandhinagar",
        "Gir Somnath", "Jamnagar", "Junagadh", "Kutch", "Kheda", "Mahisagar", "Mehsana",
        "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan", "Porbandar", "Rajkot",
        "Sabarkantha", "Surat", "Surendranagar", "Tapi", "Vadodara", "Valsad",
    ],
    "Punjab": [
        "Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib", "Fazilka",
        "Ferozepur", "Gurdaspur", "Hoshiarpur", "Jalandhar", "Kapurthala", "Ludhiana",
        "Mansa", "Moga", "Muktsar", "Pathankot", "Patiala", "Rupnagar", "SAS Nagar",
        "Sangrur", "Shaheed Bhagat Singh Nagar", "Tarn Taran",
    ],
    "Uttar Pradesh": [
        "Agra", "Aligarh", "Prayagraj", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya",
        "Ayodhya", "Azamgarh", "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda",
        "Barabanki", "Bareilly", "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr",
        "Chandauli", "Chitrakoot", "Deoria", "Etah", "Etawah", "Farrukhabad", "Fatehpur",
        "Firozabad", "Gautam Buddha Nagar", "Ghaziabad", "Ghazipur", "Gonda", "Gorakhpur",
        "Jhansi", "Kanpur Nagar", "Lucknow", "Mathura", "Meerut", "Moradabad", "Muzaffarnagar",
        "Saharanpur", "Varanasi",
    ],
    "Madhya Pradesh": [
        "Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar", "Dewas", "Satna",
        "Ratlam", "Rewa", "Katni", "Singrauli", "Burhanpur", "Khandwa", "Morena", "Bhind",
        "Chhindwara", "Guna", "Shivpuri", "Vidisha", "Chhatarpur", "Damoh", "Mandsaur",
    ],
    "Rajasthan": [
        "Ajmer", "Alwar", "Bikaner", "Barmer", "Bharatpur", "Bhilwara", "Chittorgarh",
        "Churu", "Dausa", "Dholpur", "Dungarpur", "Hanumangarh", "Jaipur", "Jaisalmer",
        "Jalore", "Jhalawar", "Jhunjhunu", "Jodhpur", "Kota", "Nagaur", "Pali", "Sikar",
        "Sirohi", "Sri Ganganagar", "Tonk", "Udaipur",
    ],
    "Tamil Nadu": [
        "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul", "Erode", "Kanchipuram",
        "Kanyakumari", "Karur", "Madurai", "Nagapattinam", "Namakkal", "Salem", "Thanjavur",
        "The Nilgiris", "Tiruchirappalli", "Tirunelveli", "Tiruvallur", "Vellore", "Villupuram",
    ],
    "Andhra Pradesh": [
        "Anantapur", "Chittoor", "East Godavari", "Guntur", "Krishna", "Kurnool", "Prakasam",
        "Srikakulam", "Sri Potti Sriramulu Nellore", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa",
    ],
    "Telangana": [
        "Adilabad", "Bhadradri Kothagudem", "Hyderabad", "Jagtial", "Jangaon", "Karimnagar",
        "Khammam", "Mahabubnagar", "Medak", "Nalgonda", "Nizamabad", "Rangareddy", "Siddipet",
        "Suryapet", "Warangal Rural", "Warangal Urban",
    ],
    "Kerala": [
        "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam",
        "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad",
    ],
}

DISTRICT_ALIASES = {
    "aurangabad": "Chhatrapati Sambhajinagar",
    "osmanabad": "Dharashiv",
    "bangalore": "Bengaluru Urban",
    "bengaluru": "Bengaluru Urban",
    "belgaum": "Belagavi",
    "mysore": "Mysuru",
    "gulbarga": "Kalaburagi",
    "bijapur": "Vijayapura",
    "shimoga": "Shivamogga",
    "bellary": "Ballari",
    "tumkur": "Tumakuru",
    "allahabad": "Prayagraj",
    "faizabad": "Ayodhya",
    "nellore": "Sri Potti Sriramulu Nellore",
    "kadapa": "YSR Kadapa",
    "mumbai": "Mumbai City",
    "mohali": "SAS Nagar",
    "noida": "Gautam Buddha Nagar",
}


def _ocr_image(image):
    if pytesseract is None:
        raise HTTPException(
            status_code=500,
            detail="pytesseract is not installed."
        )

    tesseract_cmd = getattr(pytesseract.pytesseract, "tesseract_cmd", "tesseract")
    if not shutil.which(tesseract_cmd) and not Path(tesseract_cmd).exists():
        raise HTTPException(
            status_code=500,
            detail="Tesseract OCR engine is not installed or not configured on the server."
        )

    from PIL import ImageOps, ImageFilter, ImageEnhance

    image = ImageOps.exif_transpose(image).convert("RGB")

    if image.width * image.height > MAX_IMAGE_PIXELS:
        raise HTTPException(
            status_code=413,
            detail="Image is too large to process."
        )

    gray = ImageOps.grayscale(image)

    # Enlarge small reports for better recognition.
    if gray.width < 2400:
        scale = 2400 / gray.width
        gray = gray.resize(
            (2400, max(1, int(gray.height * scale)))
        )

    gray = ImageOps.autocontrast(gray)
    gray = ImageEnhance.Contrast(gray).enhance(1.8)
    gray = gray.filter(ImageFilter.SHARPEN)

    # Try multiple layouts because lab tables vary.
    results = []

    for psm in (6, 4, 11):
        try:
            text = pytesseract.image_to_string(
                gray,
                config=f"--oem 3 --psm {psm}"
            )
            results.append(text)
        except Exception as exc:
            print(f"OCR mode {psm} failed: {exc}")

    best = max(
        results,
        key=lambda text: (
            sum(ch.isdigit() for ch in text) * 3
            + sum(ch.isalpha() for ch in text)
        ),
        default=""
    )

    print("--- SOIL REPORT OCR TEXT ---")
    print(best[:1500])
    print("--- END OCR TEXT ---")

    if not best.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text detected in the scanned document. Please upload a clearer scan or PDF."
        )

    return best


def _reconstruct_pdf_rows(page):
    """Group PyMuPDF word boxes into visual lines so multi-column PDF tables stay aligned."""
    words = page.get_text("words") or []
    if not words:
        return ""
    # Sort top-to-bottom, then left-to-right
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    rows = []
    current_row = []
    current_y = None
    for w in words:
        x0, y0, x1, y1, word = w[0], w[1], w[2], w[3], str(w[4]).strip()
        if not word:
            continue
        mid_y = (y0 + y1) / 2.0
        if current_y is None or abs(mid_y - current_y) <= 4.5:
            current_row.append((x0, x1, word))
            current_y = mid_y if current_y is None else (current_y * 0.7 + mid_y * 0.3)
        else:
            rows.append(current_row)
            current_row = [(x0, x1, word)]
            current_y = mid_y
    if current_row:
        rows.append(current_row)

    formatted_lines = []
    for row in rows:
        row.sort(key=lambda item: item[0])
        parts = []
        prev_x1 = None
        for x0, x1, word in row:
            if prev_x1 is not None and (x0 - prev_x1) > 18:
                parts.append(" | ")
            elif parts:
                parts.append(" ")
            parts.append(word)
            prev_x1 = x1
        formatted_lines.append("".join(parts))
    return "\n".join(formatted_lines)


def extract_text(filename: str, content_type: str, data: bytes):
    ext = Path(filename or "").suffix.lower()
    if data.lstrip()[:5].startswith(b"%PDF") or ext == ".pdf" or "pdf" in (content_type or "").lower():
        try:
            import pymupdf
            from PIL import Image
            doc = pymupdf.open(stream=data, filetype="pdf")
            if getattr(doc, "is_encrypted", False) or getattr(doc, "needs_pass", False):
                raise HTTPException(status_code=400, detail="The uploaded PDF is password-protected or encrypted. Please upload an unprotected PDF.")
            if len(doc) == 0:
                raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")
            if len(doc) > MAX_PDF_PAGES:
                raise HTTPException(status_code=413, detail=f"PDF exceeds {MAX_PDF_PAGES} pages.")
            pieces = []
            for page in doc:
                raw_text = page.get_text("text").strip()
                row_text = _reconstruct_pdf_rows(page).strip()
                combined_text = row_text if row_text else raw_text
                if raw_text and row_text and raw_text != row_text:
                    combined_text = f"{row_text}\n{raw_text}"

                has_images = bool(page.get_images(full=True))
                has_digits = any(ch.isdigit() for ch in raw_text)

                # Run OCR if page has almost no text or is a scanned image page with embedded images and no numeric readings
                if len(raw_text) < 15 or (has_images and (len(raw_text) < 100 or not has_digits)):
                    pix = page.get_pixmap(matrix=pymupdf.Matrix(300 / 72, 300 / 72), alpha=False)
                    image = Image.open(io.BytesIO(pix.tobytes("png")))
                    try:
                        ocr_text = _ocr_image(image)
                        combined_text = f"{combined_text}\n{ocr_text}".strip() if combined_text else ocr_text
                    except HTTPException as ocr_exc:
                        if not combined_text:
                            raise ocr_exc
                pieces.append(combined_text)
            extracted_text = "\n".join(p for p in pieces if p).strip()
            if not extracted_text:
                raise HTTPException(status_code=422, detail="The PDF contains no readable text or scanned pages. Please provide a clear PDF.")
            return extracted_text, "pdf"
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read PDF. The file may be invalid, corrupted, or password-protected: {exc}")
    if ext in (".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp") or (content_type or "").startswith("image/"):
        try:
            from PIL import Image
            return _ocr_image(Image.open(io.BytesIO(data))), "image"
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read image: {exc}")
    if ext == ".docx" or "wordprocessingml" in (content_type or "").lower():
        try:
            from docx import Document
            doc = Document(io.BytesIO(data))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    parts.append(" | ".join(cell.text.strip() for cell in row.cells))
            return "\n".join(parts), "docx"
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read DOCX. Install python-docx. Details: {exc}")
    if ext in (".txt", ".csv") or (content_type or "").startswith("text/"):
        try:
            return data.decode("utf-8-sig", errors="replace"), ext.lstrip(".") or "text"
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read text file: {exc}")
    if ext in (".xlsx", ".xls"):
        try:
            book = pd.ExcelFile(io.BytesIO(data))
            parts = []
            for sheet in book.sheet_names:
                parts.append(pd.read_excel(book, sheet_name=sheet, header=None).fillna("").to_string(index=False, header=False))
            return "\n".join(parts), "spreadsheet"
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read spreadsheet. Install openpyxl for XLSX. Details: {exc}")
    if ext == ".doc":
        raise HTTPException(status_code=415, detail="Legacy .doc files are not directly supported. Save/convert the file to .docx or PDF and upload again.")
    raise HTTPException(status_code=415, detail="Unsupported file. Upload PDF, PNG/JPG, DOCX, TXT, CSV, or XLSX.")


FIELD_BOUNDS = {
    "nitrogen": (0, 300),
    "phosphorus": (0, 300),
    "potassium": (0, 400),
    "ph": (0, 14),
    "soil_moisture": (0, 100),
    "temperature": (-10, 60),
    "humidity": (0, 100),
    "rainfall": (0, 2000),
    "land_area": (0.001, 100000),
    "organic_matter": (0, 100),
}

NEXT_FIELD_BOUNDARY = re.compile(
    r"\||\b(?:total\s+nitrogen|available\s+nitrogen|nitrogen|available\s+n|"
    r"available\s+phosphor(?:us|ous)|phosphor(?:us|ous)|available\s+p|p2o5|"
    r"available\s+potassium|potassium|potash|available\s+k|k2o|"
    r"soil\s+ph|ph\s+value|ph|soil\s+moisture|moisture\s+content|moisture|"
    r"temperature|temp|relative\s+humidity|humidity|rainfall|precipitation|"
    r"land\s+area|farm\s+area|plot\s+area|organic\s+matter|organic\s+carbon|"
    r"soil\s+type|season|district|state)\b",
    re.I
)


def _num(value):
    try:
        cleaned = str(value).strip().replace(",", "")
        return round(float(cleaned), 3)
    except (AttributeError, ValueError):
        return None


def _strip_noise_before_number(segment):
    """Remove chemical formulas, pH ratios, range brackets, and units so we extract the actual reading."""
    s = segment
    # Remove chemical formulas like P2O5, K2O, H2O, CaCO3, NH4, NO3, SO4, CO2
    s = re.sub(r"\b(?:P2O5|K2O|H2O|CaCO3|MgCO3|NH4|NO3|SO4|CO2|N2O)\b", " ", s, flags=re.I)
    # Remove parenthesized ratios like (1:2.5 water) or (1:2)
    s = re.sub(r"\(\s*\d+\s*:\s*\d+(?:\.\d+)?[^)]*\)", " ", s, flags=re.I)
    # Remove bracketed or parenthesized numeric ranges like [0-300] or (0 - 300 ppm)
    s = re.sub(r"[\[(]\s*\d+(?:\.\d+)?\s*[-–to]+\s*\d+(?:\.\d+)?[^)\]]*[\])]", " ", s, flags=re.I)
    # Remove explicit range phrases like "Range: 0-300" or "Normal: 3.5 - 9.5"
    s = re.sub(r"\b(?:range|limit|scale|normal\s+range)\s*[:=\-]?\s*\d+(?:\.\d+)?\s*[-–to]+\s*\d+(?:\.\d+)?", " ", s, flags=re.I)
    # Remove parenthesized unit/symbol labels like (N), (P), (K), (kg/ha), (ppm), (°C), (%), (mm)
    s = re.sub(r"\(\s*[A-Za-z°%/\s]+\s*\)", " ", s)
    return s


def _extract_numeric_after_match(remainder, allow_negative=False):
    """Extract the numeric measurement from the remainder of a matched line segment."""
    # Stop at pipe delimiter or next distinct parameter label so we don't steal another field's number
    segment = remainder
    next_lbl = NEXT_FIELD_BOUNDARY.search(segment)
    if next_lbl and next_lbl.start() > 0:
        segment = segment[:next_lbl.start()]
    elif "|" in segment:
        segment = segment.split("|", 1)[0]

    cleaned = _strip_noise_before_number(segment)
    pattern = r"([-+]?\d+(?:\.\d+)?)" if allow_negative else r"(?<![\w.\-])(\d+(?:\.\d+)?)"
    # Reject values like "< 0.50" only if there is another number later on the same segment
    matches = list(re.finditer(pattern, cleaned))
    if not matches:
        return None
    for m in matches:
        prefix = cleaned[:m.start()].rstrip()
        if prefix.endswith(("<", ">", "≤", "≥")) and len(matches) > 1:
            continue
        return m.group(1)
    return matches[0].group(1)


def _match_state(text):
    # 1) Explicit "State: <Name>" label
    for m in re.finditer(r"\bstate\s*[:=\-|]\s*([A-Za-z][A-Za-z\s]{1,35})", text, re.I):
        candidate = re.sub(r"\s+", " ", m.group(1)).strip()
        for state_name in INDIAN_STATES_AND_DISTRICTS:
            if state_name.lower() == candidate.lower() or candidate.lower().startswith(state_name.lower()):
                return state_name
    # 2) Scan for canonical state name anywhere in text
    for state_name in INDIAN_STATES_AND_DISTRICTS:
        if re.search(rf"\b{re.escape(state_name)}\b", text, re.I):
            return state_name
    return None


def _match_district(text, preferred_state=None):
    # Build ordered search list (prefer districts of the matched state first)
    ordered_districts = []
    if preferred_state and preferred_state in INDIAN_STATES_AND_DISTRICTS:
        ordered_districts.extend(INDIAN_STATES_AND_DISTRICTS[preferred_state])
    for state_name, dists in INDIAN_STATES_AND_DISTRICTS.items():
        if state_name != preferred_state:
            ordered_districts.extend(dists)

    # 1) Explicit "District: <Name>" label
    for m in re.finditer(r"\bdistrict\s*[:=\-|]\s*([A-Za-z][A-Za-z\s]{1,40})", text, re.I):
        candidate = re.sub(r"\s+", " ", m.group(1)).strip().lower()
        for alias, canonical in DISTRICT_ALIASES.items():
            if candidate == alias or candidate.startswith(alias + " "):
                return canonical
        for dist in ordered_districts:
            if candidate == dist.lower() or candidate.startswith(dist.lower()):
                return dist

    # 2) Scan anywhere in text for canonical district names or known aliases
    for dist in ordered_districts:
        if re.search(rf"\b{re.escape(dist)}\b", text, re.I):
            return dist
    for alias, canonical in DISTRICT_ALIASES.items():
        if re.search(rf"\b{re.escape(alias)}\b", text, re.I):
            return canonical
    return None


def _match_season(text):
    # 1) Explicit "Season: <Name>"
    for m in re.finditer(r"\b(?:cropping\s+)?season\s*[:=\-|]\s*([A-Za-z\- ]{3,20})", text, re.I):
        val = m.group(1).strip().lower()
        if "kharif" in val or "monsoon" in val:
            return "Kharif"
        if "rabi" in val or "winter" in val:
            return "Rabi"
        if "zaid" in val or "summer" in val:
            return "Zaid"
        if "year" in val or "annual" in val or "perennial" in val:
            return "Year-round"
    # 2) Canonical Indian cropping season names
    if re.search(r"\bKharif\b", text, re.I):
        return "Kharif"
    if re.search(r"\bRabi\b", text, re.I):
        return "Rabi"
    if re.search(r"\bZaid\b", text, re.I):
        return "Zaid"
    if re.search(r"\bYear-?round\b", text, re.I):
        return "Year-round"
    return None


def _match_soil_type(text):
    def classify(snippet):
        # Check Loam/Loamy first so "Sandy Loam" / "Clay Loam" maps to Loamy (2) instead of Sandy/Clay
        if re.search(r"\b(?:loam|loamy|medium\s+soil|alluvial|silty\s+loam|sandy\s+loam|clay\s+loam)\b", snippet, re.I):
            return 2
        if re.search(r"\b(?:sandy|sand)\b", snippet, re.I):
            return 1
        if re.search(r"\b(?:clay|clayey|black\s+cotton|heavy\s+black)\b", snippet, re.I):
            return 3
        return None

    # 1) Explicit "Soil Type / Texture: <Value>"
    for m in re.finditer(r"\bsoil\s*(?:type|texture|class)\s*[:=\-|]\s*([A-Za-z\s]{2,35})", text, re.I):
        res = classify(m.group(1))
        if res is not None:
            return res

    # 2) Fallback anywhere in text
    return classify(text)


def parse_soil_report(text):
    """Extract all available crop-recommendation parameters from text or OCR output."""
    clean = text.replace("\u00a0", " ").replace("\r", "\n")
    # Normalize unicode subscripts like P₂O₅ / K₂O
    clean = clean.replace("₂", "2").replace("₅", "5").replace("₃", "3").replace("₄", "4")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in clean.splitlines() if line.strip()]

    extracted = {
        "nitrogen": None,
        "phosphorus": None,
        "potassium": None,
        "ph": None,
        "soil_moisture": None,
        "temperature": None,
        "humidity": None,
        "rainfall": None,
        "state": None,
        "district": None,
        "season": None,
        "land_area": None,
        "soil_type": None,
        "organic_matter": None,
    }
    evidence = {}

    def set_value(field, raw, source):
        value = _num(raw)
        if value is None or field not in FIELD_BOUNDS:
            return False
        low, high = FIELD_BOUNDS[field]
        if not (low <= value <= high):
            return False
        if extracted[field] is None:
            extracted[field] = value
            evidence[field] = source
        return True

    # 1) Line-by-line label/value extraction (supports single-line, piped columns, and next-line values)
    field_patterns = {
        "nitrogen": [
            r"\b(?:total\s+|available\s+|soil\s+)?nitrogen\b",
            r"\bavailable\s+N\b",
            r"\btotal\s+N\b",
            r"\bN\s*\(\s*(?:ppm|mg/kg|kg/ha)\s*\)",
            r"(?:^|\|)\s*N\s*(?=[:=\-|]|$)",
        ],
        "phosphorus": [
            r"\b(?:total\s+|available\s+|soil\s+)?phosphor(?:us|ous)\b",
            r"\bavailable\s+P(?:2O5)?\b",
            r"\bP2O5\b",
            r"\bP\s*\(\s*(?:ppm|mg/kg|kg/ha)\s*\)",
            r"(?:^|\|)\s*P\s*(?=[:=\-|]|$)",
        ],
        "potassium": [
            r"\b(?:total\s+|available\s+|exchangeable\s+|soil\s+)?potassium\b",
            r"\bpotash\b",
            r"\bavailable\s+K(?:2O)?\b",
            r"\bK2O\b",
            r"\bK\s*\(\s*(?:ppm|mg/kg|kg/ha)\s*\)",
            r"(?:^|\|)\s*K\s*(?=[:=\-|]|$)",
        ],
        "ph": [
            r"\bsoil\s+pH\b",
            r"\breaction\s*\(\s*pH\s*\)",
            r"\bpH\s*(?:value|level|reading)?\b",
        ],
        "soil_moisture": [
            r"\bsoil\s+moisture\b",
            r"\bmoisture\s*(?:content|level|%)?\b",
            r"\bwater\s+content\b",
        ],
        "temperature": [
            r"\b(?:ambient\s+|air\s+|soil\s+|avg\.?\s*|average\s+|mean\s+)?temperature\b",
            r"\b(?:ambient\s+|air\s+|soil\s+|avg\.?\s*|average\s+|mean\s+)?temp\.?(?:\s*\(\s*°?\s*C\s*\)|\s*(?=[:=\-|]|$))",
        ],
        "humidity": [
            r"\brelative\s+humidity\b",
            r"\bair\s+humidity\b",
            r"\bhumidity\b",
            r"\bRH\b(?:\s*\(%\)|\s*(?=[:=\-|]|$))",
        ],
        "rainfall": [
            r"\b(?:annual\s+|seasonal\s+|7-day\s+|average\s+|mean\s+)?rainfall\b",
            r"\bprecipitation\b",
        ],
        "land_area": [
            r"\b(?:land|farm|plot|field|cultivated|total)\s+area\b",
            r"\bfarm\s+size\b",
            r"\barea\s*\(\s*(?:acres?|ha|hectares?)\s*\)",
        ],
        "organic_matter": [
            r"\borganic\s+matter\b",
            r"\borganic\s+carbon\b",
            r"\bOM\b(?:\s*\(%\)|\s*%|\s*(?=[:=\-|]|$))",
            r"\bOC\b(?:\s*\(%\)|\s*%|\s*(?=[:=\-|]|$))",
        ],
    }

    for line_idx, line in enumerate(lines):
        # Split piped visual table cells if multiple parameters appear on one line
        segments = [seg.strip() for seg in line.split("|") if seg.strip()] if "|" in line else [line]
        for seg_idx, seg in enumerate(segments):
            for field, patterns in field_patterns.items():
                if extracted[field] is not None:
                    continue
                for pattern in patterns:
                    match = re.search(pattern, seg, re.I)
                    if not match:
                        continue
                    remainder = seg[match.end():]
                    allow_neg = field == "temperature"
                    raw_num = _extract_numeric_after_match(remainder, allow_negative=allow_neg)
                    if raw_num is not None and set_value(field, raw_num, line):
                        break
                    # Check next pipe cell if this cell was just the label (e.g. "Nitrogen (N) | 90 | kg/ha")
                    if seg_idx + 1 < len(segments):
                        next_cell_num = _extract_numeric_after_match(segments[seg_idx + 1], allow_negative=allow_neg)
                        if next_cell_num is not None and set_value(field, next_cell_num, line):
                            break
                    # Check next line if label was on its own row
                    if line_idx + 1 < len(lines):
                        next_line = lines[line_idx + 1]
                        if not NEXT_FIELD_BOUNDARY.match(next_line):
                            next_line_num = _extract_numeric_after_match(next_line, allow_negative=allow_neg)
                            if next_line_num is not None and set_value(field, next_line_num, f"{line} -> {next_line}"):
                                break

    # 2) Horizontal header-row table fallback (e.g., "N | P | K | pH" followed by "90 | 42 | 43 | 6.5")
    header_aliases = {
        "nitrogen": re.compile(r"^(?:nitrogen|available\s+n|total\s+n|n(?:\s*\([^)]+\))?)$", re.I),
        "phosphorus": re.compile(r"^(?:phosphor(?:us|ous)|available\s+p|p2o5|p(?:\s*\([^)]+\))?)$", re.I),
        "potassium": re.compile(r"^(?:potassium|potash|available\s+k|k2o|k(?:\s*\([^)]+\))?)$", re.I),
        "ph": re.compile(r"^(?:soil\s+ph|ph(?:\s*\([^)]+\))?)$", re.I),
        "soil_moisture": re.compile(r"^(?:soil\s+moisture|moisture(?:\s*\([^)]+\))?)$", re.I),
        "temperature": re.compile(r"^(?:temperature|temp(?:\s*\([^)]+\))?)$", re.I),
        "humidity": re.compile(r"^(?:humidity|rh(?:\s*\([^)]+\))?)$", re.I),
        "rainfall": re.compile(r"^(?:rainfall|precipitation(?:\s*\([^)]+\))?)$", re.I),
        "organic_matter": re.compile(r"^(?:organic\s+matter|organic\s+carbon|om|oc)$", re.I),
    }

    for idx, line in enumerate(lines[:-1]):
        cols = [c.strip() for c in re.split(r"\s*\|\s*|\s{2,}", line) if c.strip()]
        if len(cols) < 3:
            continue
        col_map = {}
        for c_idx, col_text in enumerate(cols):
            for field, h_re in header_aliases.items():
                if h_re.match(col_text):
                    col_map[c_idx] = field
                    break
        if len(col_map) >= 3:
            val_line = lines[idx + 1]
            val_cols = [c.strip() for c in re.split(r"\s*\|\s*|\s{2,}", val_line) if c.strip()]
            if len(val_cols) == len(cols):
                for c_idx, field in col_map.items():
                    if extracted[field] is None:
                        num_match = re.search(r"([-+]?\d+(?:\.\d+)?)", val_cols[c_idx])
                        if num_match:
                            set_value(field, num_match.group(1), f"{line} / {val_line}")

    # 3) Categorical & location fields
    extracted["state"] = _match_state(clean)
    extracted["district"] = _match_district(clean, preferred_state=extracted["state"])
    extracted["season"] = _match_season(clean)
    extracted["soil_type"] = _match_soil_type(clean)

    # Track the 13 core Crop Recommendation fields for reporting
    core_fields = [
        "nitrogen", "phosphorus", "potassium", "ph", "soil_moisture",
        "temperature", "humidity", "rainfall", "state", "district",
        "season", "land_area", "soil_type"
    ]
    extracted_fields = [f for f in core_fields if extracted.get(f) is not None]
    missing = [f for f in core_fields if extracted.get(f) is None]

    warnings = []
    if missing:
        warnings.append(
            f"Missing parameters ({len(missing)}): {', '.join(missing)}. Left empty for manual entry."
        )

    return {
        "extracted": extracted,
        "extracted_fields": extracted_fields,
        "evidence": evidence,
        "missing_fields": missing,
        "warnings": warnings,
        "needs_review": bool(missing),
        "text_preview": clean[:5000],
    }


@app.post("/extract-soil-report")
async def extract_soil_report(file: UploadFile = File(...)):
    filename = file.filename or "upload"
    data = await file.read(MAX_FILE_SIZE + 1)
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File is too large. Maximum upload size is 10 MB.")
    text, detected_type = extract_text(filename, file.content_type or "", data)
    parsed = parse_soil_report(text)
    extracted_count = len(parsed["extracted_fields"]) + (1 if parsed["extracted"].get("organic_matter") is not None else 0)
    if extracted_count == 0:
        raise HTTPException(
            status_code=422,
            detail="The uploaded file does not contain recognized agricultural soil or field parameters (such as Nitrogen, Phosphorus, Potassium, or Soil pH). Please verify the document or enter parameters manually."
        )
    return {
        "message": "Soil report processed. Review extracted values before submitting.",
        "filename": filename,
        "detected_file_type": detected_type,
        **parsed,
    }
