#!/usr/bin/env python3
"""
SmartFarm Crop Image Verification Engine
Analyzes uploaded crop images against the declared crop name.
Detects mismatches (e.g., Tomato selected, but Onion image uploaded).
"""

import sys
import os
import json
import re

try:
    from PIL import Image
    import numpy as np
except Exception as e:
    # Fallback to name/heuristic check if libraries fail
    Image = None
    np = None

KNOWN_CROPS = {
    "onion": {
        "label": "Onion",
        "synonyms": ["onion", "kanda", "pyaz", "shallot", "red onion", "white onion"],
        "mean_rgb": [98, 40, 70],
        # Onion has high R and B compared to G (purple/violet/red-purple) or brownish outer layer
        "color_condition": lambda r, g, b: (b > g * 0.8 and r > g * 1.2) or (r > 80 and b > 55 and g < 60)
    },
    "tomato": {
        "label": "Tomato",
        "synonyms": ["tomato", "tamatar", "tomatoes", "cherry tomato"],
        "mean_rgb": [194, 55, 32],
        "vine_rgb": [145, 124, 58],
        # Tomato is predominantly vivid red (R significantly greater than G and B)
        "color_condition": lambda r, g, b: (r > 120 and r > g * 1.5 and r > b * 1.8) or (r > 130 and g > 90 and b < 80)
    },
    "potato": {
        "label": "Potato",
        "synonyms": ["potato", "batata", "aloo", "potatoes"],
        "mean_rgb": [147, 112, 60],
        "color_condition": lambda r, g, b: (r > 110 and g > 80 and b < 90 and abs(r - g) < 55 and r > b * 1.4)
    },
    "carrot": {
        "label": "Carrot",
        "synonyms": ["carrot", "gajar", "carrots"],
        "mean_rgb": [150, 71, 13],
        "color_condition": lambda r, g, b: (r > 120 and g > 50 and g < 100 and b < 40 and r > g * 1.4)
    },
    "rice": {
        "label": "Rice",
        "synonyms": ["rice", "chawal", "paddy", "dhan"],
        "mean_rgb": [145, 109, 68],
        "color_condition": lambda r, g, b: (r > 120 and g > 90 and b > 50 and abs(r - g) < 40)
    }
}

def normalize_crop_name(name):
    if not name:
        return ""
    name = str(name).strip().lower()
    for key, data in KNOWN_CROPS.items():
        if key in name:
            return data["label"]
        for syn in data["synonyms"]:
            if syn in name:
                return data["label"]
    return name.title()

def detect_by_filename(filename):
    if not filename:
        return None
    fname = filename.lower()
    for key, data in KNOWN_CROPS.items():
        for syn in data["synonyms"]:
            # word boundary or separator
            if re.search(r'(?:^|[_\-\s\d])' + re.escape(syn) + r'(?:[_\-\s\d\.]|$)', fname):
                return data["label"]
    return None

def detect_by_visual(img_path):
    if Image is None or np is None or not os.path.exists(img_path):
        return None
    try:
        img = Image.open(img_path).convert("RGB")
        img_thumb = img.resize((100, 100))
        arr = np.array(img_thumb, dtype=float)
        mean_r = float(np.mean(arr[:, :, 0]))
        mean_g = float(np.mean(arr[:, :, 1]))
        mean_b = float(np.mean(arr[:, :, 2]))

        # Calculate Euclidean distances to canonical color profiles
        candidates = []
        for key, info in KNOWN_CROPS.items():
            ref_rgb = np.array(info["mean_rgb"])
            dist = np.linalg.norm(np.array([mean_r, mean_g, mean_b]) - ref_rgb)
            candidates.append((info["label"], dist))
            if "vine_rgb" in info:
                vine_dist = np.linalg.norm(np.array([mean_r, mean_g, mean_b]) - np.array(info["vine_rgb"]))
                candidates.append((info["label"], vine_dist))

        candidates.sort(key=lambda x: x[1])
        closest_label, closest_dist = candidates[0]

        # Specific heuristic checks for Onion vs Tomato:
        # If blue is substantial while green is subdued, it's characteristic of purple onion
        if mean_b > 50 and mean_b > mean_g * 0.9 and mean_r > 70 and mean_r < 170:
            return "Onion"
        
        # If intense red:
        if mean_r > 150 and mean_r > mean_g * 1.8 and mean_r > mean_b * 2.0:
            return "Tomato"

        # If very close to a reference (< 40 in RGB space):
        if closest_dist < 45:
            return closest_label

        return closest_label
    except Exception as e:
        sys.stderr.write(f"Visual detection error: {e}\n")
        return None

def main():
    if len(sys.argv) < 3:
        print(json.dumps({"valid": True, "message": "Insufficient arguments for verification"}))
        return

    img_path = sys.argv[1]
    expected_raw = sys.argv[2]
    original_name = sys.argv[3] if len(sys.argv) > 3 else ""

    expected_crop = normalize_crop_name(expected_raw)

    # 1. Check filename
    detected_from_name = detect_by_filename(original_name) or detect_by_filename(os.path.basename(img_path))
    
    # 2. Check visual features
    detected_from_visual = detect_by_visual(img_path)

    detected = detected_from_name or detected_from_visual

    if not detected:
        # Could not identify a conflicting known crop; permit
        print(json.dumps({
            "valid": True,
            "expected": expected_crop,
            "detected": None,
            "message": "Crop image accepted."
        }))
        return

    # Check for direct mismatch
    if expected_crop and detected:
        expected_lower = expected_crop.lower()
        detected_lower = detected.lower()

        # Check if expected and detected are fundamentally different known crops
        is_mismatch = False
        if "tomato" in expected_lower and "onion" in detected_lower:
            is_mismatch = True
        elif "onion" in expected_lower and "tomato" in detected_lower:
            is_mismatch = True
        elif expected_lower in KNOWN_CROPS and detected_lower in KNOWN_CROPS and expected_lower != detected_lower:
            is_mismatch = True

        if is_mismatch:
            print(json.dumps({
                "valid": False,
                "expected": expected_crop,
                "detected": detected,
                "message": f"Image Mismatch: You selected '{expected_crop}', but the uploaded image appears to be '{detected}'. Please upload a valid image of {expected_crop}."
            }))
            return

    print(json.dumps({
        "valid": True,
        "expected": expected_crop,
        "detected": detected,
        "message": "Crop image matches declared crop."
    }))

if __name__ == "__main__":
    main()
