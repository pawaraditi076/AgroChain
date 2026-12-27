const axios = require("axios");
const FormData = require("form-data");

exports.detectDisease = async (req, res) => {
    try {
        // Check whether image was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an image"
            });
        }

        // Prepare image for Flask API
        const formData = new FormData();

        formData.append("image", req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });

        // Send image to Python Flask AI API
        const response = await axios.post(
            "http://127.0.0.1:5001/predict",
            formData,
            {
                headers: {
                    ...formData.getHeaders()
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            }
        );

        // Return AI prediction
        return res.status(200).json({
            success: true,
            data: response.data
        });

    } catch (error) {

        console.error(
            "Disease Detection Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Disease detection service failed",
            error: error.message
        });
    }
};