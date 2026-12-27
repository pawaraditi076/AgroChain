const express = require("express");
const router = express.Router();
const {
  sendEmail,
  verifyEmailConnection,
} = require("../services/emailService");

// Temporary development-only endpoint
router.post("/test", async (req, res) => {
  // Prevent this test endpoint from being used in production.
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({ message: "Not found" });
  }

  const { to } = req.body;

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid recipient email address.",
    });
  }

  try {
    await verifyEmailConnection();

    await sendEmail({
      to,
      subject: "SmartFarm Email Test",
      text: "Your SmartFarm Gmail email service is working successfully!",
      html: `
        <h2>SmartFarm Email Test</h2>
        <p>Your Gmail email service is working successfully!</p>
      `,
    });

    return res.json({
      success: true,
      message: "Test email sent successfully.",
    });
  } catch (error) {
    console.error("Email test failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Email delivery failed. Check backend configuration.",
    });
  }
});

module.exports = router;