
import { useState, useRef, useEffect } from "react";

import {
    FaTimes,
    FaPlus,
    FaCamera,
    FaImage,
    FaTrash,
} from "react-icons/fa";

import { useToast } from "./ToastProvider";
import {
    checkCropImageMismatch,
    validateDecimalDigits,
    getCategoryForCrop,
    checkCropDescriptionMismatch
} from "../utils/cropImageValidator";

import "../styles/cropModal.css";

function AddCropModal({ closeModal, addCrop }) {
    // =====================================
    // TOAST NOTIFICATIONS
    // =====================================

    const { error: errorToast } = useToast();

    // =====================================
    // FORM
    // =====================================

    const [form, setForm] = useState({
        crop_name: "",
        category: "",
        quantity: "",
        price: "",
        unit: "Kg",
        description: "",
    });

    // =====================================
    // IMAGE STATE
    // =====================================

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    // =====================================
    // FILE INPUT REFERENCES
    // =====================================

    const deviceInputRef = useRef(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const cameraStreamRef = useRef(null);
    const previewUrlRef = useRef("");

    // =====================================
    // CAMERA STATE
    // =====================================

    const [showCamera, setShowCamera] = useState(false);
    const [cameraLoading, setCameraLoading] = useState(false);

    // =====================================
    // STOP CAMERA
    // =====================================

    const stopCamera = () => {
        if (cameraStreamRef.current) {
            cameraStreamRef.current
                .getTracks()
                .forEach((track) => track.stop());

            cameraStreamRef.current = null;
        }

        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        setShowCamera(false);
        setCameraLoading(false);
    };

    // Stop the camera when the component unmounts.
    useEffect(() => {
        return () => {
            if (cameraStreamRef.current) {
                cameraStreamRef.current
                    .getTracks()
                    .forEach((track) => track.stop());
            }

            if (previewUrlRef.current) {
                URL.revokeObjectURL(previewUrlRef.current);
            }
        };
    }, []);

    // =====================================
    // FORM CHANGE
    // =====================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => {
            const updated = {
                ...previous,
                [name]: value,
            };

            // Automatically assign category according to entered crop title
            if (name === "crop_name") {
                const autoCategory = getCategoryForCrop(value);
                if (autoCategory) {
                    updated.category = autoCategory;
                }
            }

            return updated;
        });
    };

    // =====================================
    // HANDLE IMAGE SELECTION
    // =====================================

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        // Validate image type.
        const allowedTypes = [
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            errorToast(
                "Please select JPG, JPEG, PNG or WEBP image."
            );

            e.target.value = "";
            return;
        }

        // Validate image size.
        const maxSize = 5 * 1024 * 1024;

        if (file.size > maxSize) {
            errorToast("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        // Release the previous preview URL.
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
        }

        setImageFile(file);

        const previewUrl = URL.createObjectURL(file);

        previewUrlRef.current = previewUrl;
        setImagePreview(previewUrl);

        // Immediate check if crop_name is already typed
        if (form.crop_name) {
            checkCropImageMismatch(file, form.crop_name).then((check) => {
                if (!check.valid) {
                    errorToast(check.message);
                }
            });
        }
    };

    // =====================================
    // OPEN CAMERA
    // =====================================

    const openCamera = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            errorToast(
                "Camera access is unavailable. Use localhost or HTTPS and check your browser."
            );
            return;
        }

        setCameraLoading(true);

        try {
            const stream =
                await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: { ideal: "environment" },
                    },
                    audio: false,
                });

            cameraStreamRef.current = stream;
            setShowCamera(true);

            // Attach the stream after React renders the video.
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Camera Error:", err);

            let message =
                "Unable to open camera. Please check camera permissions.";

            if (
                err.name === "NotAllowedError" ||
                err.name === "PermissionDeniedError"
            ) {
                message =
                    "Camera permission denied. Allow camera access in your browser settings.";
            } else if (
                err.name === "NotFoundError" ||
                err.name === "DevicesNotFoundError"
            ) {
                message =
                    "No camera was found. Please choose an image from your device.";
            } else if (err.name === "NotReadableError") {
                message =
                    "Camera is already in use by another application.";
            }

            errorToast(message);

            if (cameraStreamRef.current) {
                cameraStreamRef.current
                    .getTracks()
                    .forEach((track) => track.stop());

                cameraStreamRef.current = null;
            }
        } finally {
            setCameraLoading(false);
        }
    };

    // Attach the stream when the video element becomes available.
    useEffect(() => {
        if (showCamera && videoRef.current && cameraStreamRef.current) {
            videoRef.current.srcObject = cameraStreamRef.current;

            videoRef.current.play().catch((err) => {
                console.warn("Video playback:", err);
            });
        }
    }, [showCamera]);

    // =====================================
    // CAPTURE PHOTO
    // =====================================

    const capturePhoto = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas || video.videoWidth === 0) {
            errorToast("Camera is not ready. Please try again.");
            return;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        if (!context) {
            errorToast("Unable to capture photo.");
            return;
        }

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        );

        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    errorToast(
                        "Unable to capture photo. Please try again."
                    );
                    return;
                }

                const file = new File(
                    [blob],
                    `crop-${Date.now()}.jpg`,
                    { type: "image/jpeg" }
                );

                // Reuse existing validation and preview logic.
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);

                handleImageChange({
                    target: {
                        files: dataTransfer.files,
                        value: "",
                    },
                });

                stopCamera();
            },
            "image/jpeg",
            0.92
        );
    };

    // =====================================
    // REMOVE IMAGE
    // =====================================

    const removeImage = () => {
        setImageFile(null);

        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = "";
        }

        setImagePreview("");

        if (deviceInputRef.current) {
            deviceInputRef.current.value = "";
        }
    };

    // =====================================
    // HANDLE SUBMIT
    // =====================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.crop_name.trim() ||
            !form.category ||
            form.quantity === "" ||
            form.price === ""
        ) {
            errorToast("Please fill all required fields.");
            return;
        }

        if (form.crop_name.trim().length < 2) {
            errorToast("Crop title must be at least 2 characters.");
            return;
        }

        if (/^\d+$/.test(form.crop_name.trim())) {
            errorToast("Crop title cannot be purely numbers. Please enter a valid produce name.");
            return;
        }

        // Validate that description matches crop title
        if (form.description) {
            const descCheck = checkCropDescriptionMismatch(form.crop_name, form.description);
            if (!descCheck.valid) {
                errorToast(descCheck.message);
                return;
            }
        }

        // Validate or enforce compatible category
        const expectedCat = getCategoryForCrop(form.crop_name);
        if (expectedCat && form.category && form.category !== expectedCat && form.category !== "Other") {
            errorToast(`Category mismatch: '${form.crop_name}' is typically categorized as '${expectedCat}'. Please select the matching category.`);
            return;
        }

        if (
            Number(form.quantity) <= 0 ||
            Number(form.price) <= 0
        ) {
            errorToast(
                "Quantity and price must be greater than zero. Negative weights or zero values are strictly not allowed."
            );
            return;
        }

        if (!validateDecimalDigits(form.quantity, 3)) {
            errorToast(
                "Quantity/weight can have at most 3 digits after the decimal point (e.g. 10.500)."
            );
            return;
        }

        if (!validateDecimalDigits(form.price, 3)) {
            errorToast(
                "Price can have at most 3 digits after the decimal point (e.g. 25.500)."
            );
            return;
        }

        // Crop image verification (e.g. tomato selected but onion uploaded)
        if (imageFile) {
            const check = await checkCropImageMismatch(imageFile, form.crop_name);
            if (!check.valid) {
                errorToast(check.message);
                return;
            }
        }

        // Stop camera before closing the modal.
        stopCamera();

        addCrop({
            ...form,
            crop_id: Date.now(),
            quantity: Number(form.quantity),
            price: Number(form.price),
            image: imageFile,
        });

        closeModal();
    };

    // =====================================
    // CLOSE MODAL
    // =====================================

    const handleClose = () => {
        stopCamera();
        closeModal();
    };

    // =====================================
    // UI
    // =====================================

    return (
        <div
            className="modal-overlay"
            onClick={handleClose}
        >
            <div
                className="crop-modal"
                onClick={(e) => e.stopPropagation()}
            >
                {/* HEADER */}

                <div className="modal-header">
                    <div>
                        <p>FARMER MARKETPLACE</p>
                        <h2>Add New Crop</h2>
                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={handleClose}
                    >
                        <FaTimes />
                    </button>
                </div>

                {/* FORM */}

                <form
                    onSubmit={handleSubmit}
                    className="crop-form"
                >
                    {/* CROP NAME */}

                    <div className="form-group">
                        <label>Crop Name *</label>

                        <input
                            type="text"
                            name="crop_name"
                            placeholder="e.g. Rice"
                            value={form.crop_name}
                            onChange={handleChange}
                        />
                    </div>

                    {/* CATEGORY */}

                    <div className="form-group">
                        <label>Category *</label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                        >
                            <option value="">
                                Select Category
                            </option>
                            <option value="Grains">Grains</option>
                            <option value="Vegetables">
                                Vegetables
                            </option>
                            <option value="Fruits">Fruits</option>
                            <option value="Pulses">Pulses</option>
                            <option value="Oilseeds">Oilseeds</option>
                            <option value="Cash Crops">
                                Cash Crops
                            </option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    {/* QUANTITY + UNIT */}

                    <div className="form-row">
                        <div className="form-group">
                            <label>Quantity *</label>

                            <input
                                type="number"
                                name="quantity"
                                min="0"
                                placeholder="200"
                                value={form.quantity}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Unit</label>

                            <select
                                name="unit"
                                value={form.unit}
                                onChange={handleChange}
                            >
                                <option value="Kg">Kg</option>
                                <option value="Quintal">
                                    Quintal
                                </option>
                                <option value="Ton">Ton</option>
                            </select>
                        </div>
                    </div>

                    {/* PRICE */}

                    <div className="form-group">
                        <label>Price per Unit *</label>

                        <div className="price-input">
                            <span>₹</span>

                            <input
                                type="number"
                                name="price"
                                min="0"
                                placeholder="60"
                                value={form.price}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    {/* DESCRIPTION */}

                    <div className="form-group">
                        <label>Description</label>

                        <textarea
                            name="description"
                            rows="3"
                            placeholder="Describe your crop..."
                            value={form.description}
                            onChange={handleChange}
                        />
                    </div>

                    {/* CROP IMAGE */}

                    <div className="form-group crop-image-upload">
                        <label>Crop Image</label>

                        {/* DEVICE INPUT */}

                        <input
                            ref={deviceInputRef}
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            onChange={handleImageChange}
                            hidden
                        />

                        {/* IMAGE PREVIEW */}

                        {imagePreview ? (
                            <div className="crop-image-preview">
                                <img
                                    src={imagePreview}
                                    alt="Crop Preview"
                                />

                                <button
                                    type="button"
                                    className="remove-image-btn"
                                    onClick={removeImage}
                                    title="Remove image"
                                >
                                    <FaTrash />
                                </button>
                            </div>
                        ) : (
                            <div className="crop-upload-box">
                                <div className="upload-icon">
                                    <FaImage />
                                </div>

                                <p>Upload crop photo</p>

                                <span>
                                    JPG, PNG or WEBP • Max 5 MB
                                </span>
                            </div>
                        )}

                        {/* CAMERA PREVIEW */}

                        {showCamera && (
                            <div className="camera-preview">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    style={{
                                        width: "100%",
                                        maxHeight: "350px",
                                        objectFit: "contain",
                                        borderRadius: "10px",
                                        background: "#111",
                                    }}
                                />

                                <canvas
                                    ref={canvasRef}
                                    hidden
                                />

                                <div className="image-upload-buttons">
                                    <button
                                        type="button"
                                        className="camera-image-btn"
                                        onClick={capturePhoto}
                                    >
                                        <FaCamera /> Capture Photo
                                    </button>

                                    <button
                                        type="button"
                                        className="choose-image-btn"
                                        onClick={stopCamera}
                                    >
                                        Cancel Camera
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* IMAGE BUTTONS */}

                        <div className="image-upload-buttons">
                            <button
                                type="button"
                                className="choose-image-btn"
                                onClick={() =>
                                    deviceInputRef.current?.click()
                                }
                            >
                                <FaImage /> Choose from Device
                            </button>

                            <button
                                type="button"
                                className="camera-image-btn"
                                onClick={openCamera}
                                disabled={cameraLoading || showCamera}
                            >
                                <FaCamera />

                                {cameraLoading
                                    ? "Opening Camera..."
                                    : showCamera
                                    ? "Camera Open"
                                    : "Take Photo"}
                            </button>
                        </div>
                    </div>

                    {/* ACTIONS */}

                    <div className="modal-actions">
                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={handleClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="save-crop-btn"
                        >
                            <FaPlus /> Add Crop
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddCropModal;
