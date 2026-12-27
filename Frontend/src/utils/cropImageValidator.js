/**
 * SmartFarm Crop Image Validator (Client-side)
 * Analyzes crop image files and canvas frames to detect mismatches
 * (e.g. Tomato selected, but Onion image uploaded).
 */

export const validateDecimalDigits = (val, maxDecimals = 3) => {
    if (val === "" || val === null || val === undefined) return false;
    const str = String(val).trim();
    const regex = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
    return regex.test(str);
};

export const validateNonNegativeNumber = (val) => {
    const num = Number(val);
    return !isNaN(num) && num > 0;
};

export const validatePHRange = (val) => {
    const num = Number(val);
    if (isNaN(num)) return false;
    // Soil pH actual scientific scale is 0 to 14, standard crop range is 3.5 to 9.5
    return num >= 0 && num <= 14 && validateDecimalDigits(val, 3);
};

export const checkCropImageMismatch = async (file, cropName) => {
    if (!file || !cropName) return { valid: true };

    const cleanCrop = String(cropName).trim().toLowerCase();
    const fileName = (file.name || "").toLowerCase();

    // 1. Check filename against known mismatched crop keywords
    const forbiddenMatches = [
        { crop: "tomato", badWords: ["onion", "kanda", "pyaz", "shallot", "potato", "aloo", "rice", "wheat", "carrot"] },
        { crop: "onion", badWords: ["tomato", "tamatar", "potato", "aloo", "rice", "wheat", "carrot", "apple"] },
        { crop: "potato", badWords: ["tomato", "onion", "rice", "wheat", "carrot", "apple"] },
        { crop: "carrot", badWords: ["tomato", "onion", "potato", "rice"] },
        { crop: "rice", badWords: ["tomato", "onion", "potato", "carrot", "apple"] }
    ];

    for (const rule of forbiddenMatches) {
        if (cleanCrop.includes(rule.crop)) {
            for (const bad of rule.badWords) {
                const regex = new RegExp(`(?:^|[_\-\\s\\d])${bad}(?:[_\-\\s\\d\\.]|$)`, "i");
                if (regex.test(fileName)) {
                    const capitalizedExpected = rule.crop.charAt(0).toUpperCase() + rule.crop.slice(1);
                    const capitalizedBad = bad.charAt(0).toUpperCase() + bad.slice(1);
                    return {
                        valid: false,
                        detected: capitalizedBad,
                        expected: capitalizedExpected,
                        message: `Image Mismatch Error: You selected '${capitalizedExpected}', but the uploaded image file name indicates '${capitalizedBad}'. Please upload a valid image of ${capitalizedExpected}.`
                    };
                }
            }
        }
    }

    // 2. Visual analysis using in-browser Canvas
    try {
        const bmp = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = 100;
        canvas.height = 100;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bmp, 0, 0, 100, 100);
        const imgData = ctx.getImageData(0, 0, 100, 100);
        const data = imgData.data;

        let totalR = 0;
        let totalG = 0;
        let totalB = 0;
        const totalPixels = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
            totalR += data[i];
            totalG += data[i + 1];
            totalB += data[i + 2];
        }

        const avgR = totalR / totalPixels;
        const avgG = totalG / totalPixels;
        const avgB = totalB / totalPixels;

        // Onion: Distinct purple/red-violet or brownish skin with substantial blue/purple ratio
        // Tomato: Vivid red (avgR > 135 and avgR > 1.4*avgG and avgR > 1.6*avgB)
        const isOnion = (avgB > 50 && avgB > avgG * 0.85 && avgR > 75 && avgR < 170) || (avgR > 80 && avgB > 60 && avgG < 55);
        const isTomato = (avgR > 140 && avgR > avgG * 1.4 && avgR > avgB * 1.6);

        if (cleanCrop.includes("tomato") && isOnion) {
            return {
                valid: false,
                detected: "Onion",
                expected: "Tomato",
                message: "Image Mismatch Error: You have selected 'Tomato', but the uploaded image appears to be an Onion! Please upload a valid image of Tomato."
            };
        }

        if (cleanCrop.includes("onion") && isTomato) {
            return {
                valid: false,
                detected: "Tomato",
                expected: "Onion",
                message: "Image Mismatch Error: You have selected 'Onion', but the uploaded image appears to be a Tomato! Please upload a valid image of Onion."
            };
        }
    } catch (e) {
        // If canvas analysis is unsupported on this file, proceed to server-side validation
        console.warn("Canvas image analysis error:", e);
    }

    return { valid: true };
};


/**
 * Auto-assigns or verifies crop category based on crop name
 */
export const getCategoryForCrop = (cropName) => {
    if (!cropName) return "";
    const name = String(cropName).trim().toLowerCase();

    const categories = [
        {
            category: "Vegetables",
            words: [
                "tomato", "tomatoes", "tamatar",
                "onion", "onions", "kanda", "pyaz",
                "potato", "potatoes", "batata", "aloo",
                "brinjal", "eggplant", "baingan",
                "carrot", "carrots", "gajar",
                "cabbage", "patta gobhi",
                "cauliflower", "phool gobhi",
                "spinach", "palak",
                "garlic", "lehsun", "lahsun",
                "ginger", "adrak",
                "chilli", "chili", "mirchi", "pepper",
                "cucumber", "kheera", "kakdi",
                "okra", "ladyfinger", "bhindi",
                "radish", "mooli",
                "capsicum", "shimla mirch",
                "pumpkin", "kaddu",
                "gourd", "lauki", "karela", "tinda",
                "peas", "matar", "green peas",
                "beetroot", "chukandar"
            ]
        },
        {
            category: "Fruits",
            words: [
                "apple", "seb",
                "banana", "kela",
                "mango", "aam", "alphonso",
                "orange", "santra",
                "grapes", "angoor",
                "papaya", "papita",
                "pomegranate", "anar",
                "watermelon", "tarbooz",
                "guava", "amrood",
                "pineapple", "ananas",
                "lemon", "nimbu",
                "strawberry",
                "muskmelon", "kharbooja",
                "chikoo", "sapota",
                "custard apple", "sitaphal"
            ]
        },
        {
            category: "Grains",
            words: [
                "rice", "chawal", "paddy", "dhan", "basmati",
                "wheat", "gehun",
                "maize", "corn", "makka",
                "bajra", "pearl millet",
                "jowar", "sorghum",
                "barley", "jau",
                "ragi", "finger millet",
                "oats", "rye"
            ]
        },
        {
            category: "Pulses",
            words: [
                "moong", "mung", "green gram",
                "gram", "chana", "chickpea", "bengal gram",
                "lentil", "masoor",
                "arhar", "tur", "toor", "pigeon pea",
                "urad", "black gram",
                "dal", "daal",
                "cowpea", "chawli", "lobia"
            ]
        },
        {
            category: "Oilseeds",
            words: [
                "soybean", "soya", "soy",
                "mustard", "sarson", "rai",
                "groundnut", "peanut", "mungfali",
                "sunflower",
                "sesame", "til",
                "castor", "linseed", "alsi"
            ]
        },
        {
            category: "Cash Crops",
            words: [
                "cotton", "kapaas", "kapas",
                "sugarcane", "ganna",
                "jute", "pat",
                "tobacco", "tambu",
                "tea", "chai",
                "coffee",
                "rubber"
            ]
        }
    ];

    for (const group of categories) {
        if (group.words.some(word => name.includes(word) || word.includes(name))) {
            return group.category;
        }
    }

    return "";
};

/**
 * Validates that the crop description matches the crop title
 * (e.g. Reject descriptions mentioning rice when crop is tomato)
 */
export const checkCropDescriptionMismatch = (cropTitle, description) => {
    if (!cropTitle || !description) return { valid: true };

    const cleanTitle = String(cropTitle).trim().toLowerCase();
    const cleanDesc = String(description).trim().toLowerCase();

    const commonCrops = [
        { crop: "tomato", synonyms: ["tomato", "tomatoes", "tamatar"] },
        { crop: "onion", synonyms: ["onion", "onions", "kanda", "pyaz"] },
        { crop: "potato", synonyms: ["potato", "potatoes", "batata", "aloo"] },
        { crop: "rice", synonyms: ["rice", "chawal", "paddy", "dhan"] },
        { crop: "wheat", synonyms: ["wheat", "gehun"] },
        { crop: "apple", synonyms: ["apple", "apples", "seb"] },
        { crop: "cotton", synonyms: ["cotton", "kapaas"] }
    ];

    const currentCropGroup = commonCrops.find(c => c.synonyms.some(s => cleanTitle.includes(s)));

    if (currentCropGroup) {
        for (const other of commonCrops) {
            if (other.crop !== currentCropGroup.crop) {
                for (const syn of other.synonyms) {
                    const regex = new RegExp(`(?:^|[\\s.,!?;'"])${syn}(?:[\\s.,!?;'"]|$)`, "i");
                    if (regex.test(cleanDesc) && !currentCropGroup.synonyms.some(s => cleanDesc.includes(s))) {
                        const capitalizedExpected = currentCropGroup.crop.charAt(0).toUpperCase() + currentCropGroup.crop.slice(1);
                        const capitalizedOther = syn.charAt(0).toUpperCase() + syn.slice(1);
                        return {
                            valid: false,
                            message: `Description Mismatch Error: Your crop title is '${cropTitle}', but your description refers to '${capitalizedOther}'. Please provide a description matching '${capitalizedExpected}'.`
                        };
                    }
                }
            }
        }
    }

    return { valid: true };
};
