import React, { useState } from "react";
import Navbar from "../components/Navbar";

const DiseaseDetection = () => {
    const [selectedImage, setSelectedImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        setSelectedImage(file);
        setPreview(URL.createObjectURL(file));
        setResult(null);
        setError("");
    };

    const handleDetect = async () => {
        if (!selectedImage) {
            setError("Please select a crop leaf image first.");
            return;
        }

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const formData = new FormData();
            formData.append("image", selectedImage);

            const response = await fetch(
                "http://localhost:5000/api/disease/detect",
                {
                    method: "POST",
                    body: formData,
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Disease detection failed."
                );
            }

            setResult(data.data);

        } catch (err) {
            console.error("Disease Detection Error:", err);
            setError(
                "Unable to process the image. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar />
        <div
            style={{
                maxWidth: "1200px",
                margin: "40px auto",
                padding: "20px",
                fontFamily: "Arial, sans-serif",
                color: "#073b2a",
            }}
        >

            {/* ==============================
                PAGE HEADER
            ============================== */}

            <div
                style={{
                    textAlign: "center",
                    marginBottom: "35px",
                }}
            >
                <h1
                    style={{
                        fontSize: "42px",
                        marginBottom: "10px",
                    }}
                >
                    🌱 Crop Disease Detection
                </h1>

                <p
                    style={{
                        fontSize: "20px",
                        color: "#333",
                    }}
                >
                    Upload a crop leaf image to detect possible
                    diseases using SmartFarm AI.
                </p>
            </div>


            {/* ==============================
                AI INFORMATION
            ============================== */}



            {/* ==============================
                IMAGE UPLOAD
            ============================== */}

            <div
                style={{
                    border: "2px dashed #6fa878",
                    borderRadius: "12px",
                    padding: "35px",
                    textAlign: "center",
                    marginBottom: "30px",
                }}
            >
                <h2>Select Crop Leaf Image</h2>

                <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{
                        fontSize: "17px",
                        marginTop: "15px",
                    }}
                />
            </div>


            {/* ==============================
                IMAGE PREVIEW
            ============================== */}

            {preview && (
                <div
                    style={{
                        textAlign: "center",
                        marginBottom: "30px",
                    }}
                >
                    <h2>Selected Image</h2>

                    <img
                        src={preview}
                        alt="Selected crop leaf"
                        style={{
                            width: "450px",
                            maxWidth: "100%",
                            maxHeight: "500px",
                            objectFit: "contain",
                            borderRadius: "12px",
                            border: "2px solid #ddd",
                            marginTop: "15px",
                        }}
                    />
                </div>
            )}


            {/* ==============================
                DETECT BUTTON
            ============================== */}

            {selectedImage && (
                <div
                    style={{
                        textAlign: "center",
                        marginBottom: "40px",
                    }}
                >
                    <button
                        onClick={handleDetect}
                        disabled={loading}
                        style={{
                            padding: "15px 30px",
                            fontSize: "18px",
                            background: loading
                                ? "#999"
                                : "#176b45",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            cursor: loading
                                ? "not-allowed"
                                : "pointer",
                        }}
                    >
                        {loading
                            ? "Analyzing Image..."
                            : "Detect Disease"}
                    </button>
                </div>
            )}


            {/* ==============================
                ERROR
            ============================== */}

            {error && (
                <div
                    style={{
                        background: "#fff0f0",
                        border: "1px solid #e57373",
                        color: "#b71c1c",
                        padding: "15px",
                        borderRadius: "8px",
                        marginBottom: "30px",
                        textAlign: "center",
                        fontSize: "17px",
                    }}
                >
                    ⚠️ {error}
                </div>
            )}


            {/* ==============================
                DETECTION RESULT
            ============================== */}

            {result && (
                <div
                    style={{
                        marginTop: "30px",
                        padding: "30px",
                        borderRadius: "12px",
                        background: "#f8fff9",
                        border: "1px solid #c8e6c9",
                    }}
                >
                    <h2
                        style={{
                            fontSize: "30px",
                            marginBottom: "25px",
                        }}
                    >
                        Detection Result
                    </h2>

                    {/* MAIN PREDICTION */}

                    <div
                        style={{
                            fontSize: "20px",
                            lineHeight: "1.8",
                        }}
                    >
                        <p>
                            <strong>Disease:</strong>{" "}
                            {result.prediction?.disease}
                        </p>

                        <p>
                            <strong>Confidence:</strong>{" "}
                            {result.prediction?.confidence}%
                        </p>
                    </div>


                    {/* ==============================
                        EXPERT CONSULTATION MESSAGE
                    ============================== */}

                    <div
                        style={{
                            marginTop: "25px",
                            padding: "18px",
                            background: "#fff8e1",
                            borderLeft: "5px solid #f0ad4e",
                            borderRadius: "8px",
                        }}
                    >
                        <h3
                            style={{
                                marginTop: 0,
                                color: "#7a4f00",
                            }}
                        >
                            ⚠️ Important Recommendation
                        </h3>

                        <p
                            style={{
                                fontSize: "17px",
                                lineHeight: "1.6",
                                marginBottom: 0,
                            }}
                        >
                            This AI result is intended for{" "}
                            <strong>
                                preliminary guidance only
                            </strong>
                            . Please consult an{" "}
                            <strong>
                                agricultural expert or plant
                                disease specialist
                            </strong>{" "}
                            before taking any treatment,
                            pesticide, or crop-management decision.
                        </p>
                    </div>


                    {/* ==============================
                        TOP 5 PREDICTIONS
                    ============================== */}

                    {result.top_predictions &&
                        result.top_predictions.length > 0 && (
                            <div
                                style={{
                                    marginTop: "30px",
                                }}
                            >
                                <h2>Top 5 Predictions</h2>

                                <ol
                                    style={{
                                        fontSize: "18px",
                                        lineHeight: "2",
                                    }}
                                >
                                    {result.top_predictions
                                        .slice(0, 5)
                                        .map((item, index) => (
                                            <li key={index}>
                                                <strong>
                                                    {item.disease}
                                                </strong>{" "}
                                                —{" "}
                                                {item.confidence}%
                                            </li>
                                        ))}
                                </ol>
                            </div>
                        )}
                </div>
            )}


            {/* ==============================
                FAIRNESS / LIMITATION MESSAGE
                AT BOTTOM
            ============================== */}

            

        </div>
        </>
    );
};

export default DiseaseDetection