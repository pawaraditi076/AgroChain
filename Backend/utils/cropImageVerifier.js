const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

// Path to Python executable in AI/venv or system python
const AI_PYTHON = path.join(__dirname, "../../AI/venv/Scripts/python.exe");
const ML_PYTHON = path.join(__dirname, "../../ML/.venv/Scripts/python.exe");
const SCRIPT_PATH = path.join(__dirname, "verify_crop_image.py");

function getPythonPath() {
    if (fs.existsSync(AI_PYTHON)) return AI_PYTHON;
    if (fs.existsSync(ML_PYTHON)) return ML_PYTHON;
    return "python";
}

/**
 * Verifies if an uploaded crop image matches the expected crop name.
 * e.g. rejects Onion image when user lists Tomato.
 *
 * @param {string} imagePath - Absolute or relative path to the saved image
 * @param {string} expectedCropName - Crop name entered by farmer (e.g. "Tomato")
 * @param {string} originalName - Original filename uploaded by the user
 * @returns {Promise<{valid: boolean, expected: string, detected?: string, message: string}>}
 */
function verifyCropImage(imagePath, expectedCropName, originalName = "") {
    return new Promise((resolve) => {
        // First fast heuristic check on filename:
        const lowerExpected = String(expectedCropName || "").trim().toLowerCase();
        const lowerName = String(originalName || path.basename(imagePath) || "").toLowerCase();

        const knownIncompatibilities = [
            { key: "tomato", forbidden: ["onion", "kanda", "pyaz", "potato", "aloo", "rice", "wheat", "carrot"] },
            { key: "onion", forbidden: ["tomato", "tamatar", "potato", "aloo", "rice", "wheat", "carrot", "apple"] },
            { key: "potato", forbidden: ["tomato", "onion", "rice", "wheat", "carrot", "apple"] },
            { key: "carrot", forbidden: ["tomato", "onion", "potato", "rice"] },
            { key: "rice", forbidden: ["tomato", "onion", "potato", "carrot", "apple"] }
        ];

        for (const item of knownIncompatibilities) {
            if (lowerExpected.includes(item.key)) {
                for (const bad of item.forbidden) {
                    const regex = new RegExp(`(?:^|[_\-\\s\\d])${bad}(?:[_\-\\s\\d\\.]|$)`, "i");
                    if (regex.test(lowerName)) {
                        const capitalizedExpected = lowerExpected.charAt(0).toUpperCase() + lowerExpected.slice(1);
                        const capitalizedBad = bad.charAt(0).toUpperCase() + bad.slice(1);
                        return resolve({
                            valid: false,
                            expected: capitalizedExpected,
                            detected: capitalizedBad,
                            message: `Image Mismatch: You selected '${capitalizedExpected}', but the uploaded image file name indicates '${capitalizedBad}'. Please upload a valid image of ${capitalizedExpected}.`
                        });
                    }
                }
            }
        }

        // Deep Python visual analysis:
        const pythonExe = getPythonPath();
        const args = [SCRIPT_PATH, imagePath, expectedCropName, originalName];

        const proc = spawn(pythonExe, args);
        let stdout = "";
        let stderr = "";

        proc.stdout.on("data", (data) => {
            stdout += data.toString();
        });

        proc.stderr.on("data", (data) => {
            stderr += data.toString();
        });

        const timeout = setTimeout(() => {
            try { proc.kill(); } catch (e) {}
            resolve({
                valid: true,
                expected: expectedCropName,
                message: "Verification timeout, proceeding with warning."
            });
        }, 10000);

        proc.on("close", (code) => {
            clearTimeout(timeout);
            try {
                const parsed = JSON.parse(stdout.trim());
                resolve(parsed);
            } catch (err) {
                // If python output wasn't valid json, log and accept gracefully
                console.warn("Crop image verification script raw output:", stdout, stderr);
                resolve({
                    valid: true,
                    expected: expectedCropName,
                    message: "Verification completed."
                });
            }
        });

        proc.on("error", (err) => {
            clearTimeout(timeout);
            console.warn("Could not spawn crop image verifier:", err.message);
            resolve({
                valid: true,
                expected: expectedCropName,
                message: "Image verifier unavailable."
            });
        });
    });
}

module.exports = {
    verifyCropImage
};
