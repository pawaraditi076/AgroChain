const { sendEmail } = require("../services/emailService");

// Send OTP for password reset using shared emailService configuration
async function sendResetOTPEmail(email, otp) {
    try {
        const info = await sendEmail({
            to: email,
            subject: "SmartFarm Password Reset OTP",
            text: `Your SmartFarm password reset OTP is: ${otp}. This OTP is valid for a limited time.\n\nRegards,\nSmartFarm Team`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                    <h2 style="color: #16a34a; margin: 0 0 12px 0;">SmartFarm Password Reset</h2>
                    <p>Hello,</p>
                    <p>Your password reset OTP is:</p>
                    <h2 style="color: #16a34a;">${otp}</h2>
                    <p>This OTP is valid for a limited time. Please do not share your OTP with anyone.</p>
                    <p style="margin-top: 20px;">Regards,<br><strong>SmartFarm Team</strong></p>
                </div>
            `
        });

        console.log("OTP email sent successfully:", info.messageId);
        return info;
    } catch (error) {
        console.error("OTP email delivery failed:", error.message);
        throw error;
    }
}

// Send password reset link and OTP email using shared emailService configuration
async function sendPasswordResetEmail({ to, fullName, resetLink, otp, expiresMinutes = 15 }) {
    const name = fullName ? String(fullName).trim() : "User";
    const info = await sendEmail({
        to,
        subject: "Reset Your SmartFarm Password",
        text: [
            `Dear ${name},`,
            "",
            "We received a request to reset your SmartFarm account password.",
            `Reset Link (valid for ${expiresMinutes} minutes): ${resetLink}`,
            `Or use your 6-digit OTP: ${otp}`,
            "",
            "If you did not request a password reset, please ignore this email.",
            "",
            "Regards,",
            "SmartFarm Team"
        ].join("\n"),
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #1e293b; background-color: #ffffff;">
                <div style="border-bottom: 2px solid #16a34a; padding-bottom: 12px; margin-bottom: 16px;">
                    <h2 style="color: #16a34a; margin: 0;">SmartFarm Password Reset</h2>
                </div>
                <p>Dear <strong>${name}</strong>,</p>
                <p>We received a request to reset your SmartFarm account password.</p>
                <div style="margin: 20px 0; text-align: center;">
                    <a href="${resetLink}" style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold;">Reset Password</a>
                </div>
                <p>Or use your 6-digit verification OTP: <strong style="color: #16a34a; font-size: 18px;">${otp}</strong></p>
                <p style="color: #64748b; font-size: 13px;">This link and OTP expire in ${expiresMinutes} minutes. If you did not request this, you can safely ignore this email.</p>
                <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
                <p style="color: #475569; font-size: 13px;">Regards,<br><strong>SmartFarm Team</strong></p>
            </div>
        `
    });
    return info;
}

module.exports = {
    sendResetOTPEmail,
    sendPasswordResetEmail
};
