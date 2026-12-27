const nodemailer = require("nodemailer");

function getEmailCredentials() {
  const user = process.env.EMAIL_USER ? String(process.env.EMAIL_USER).trim() : "";
  const rawPass = process.env.EMAIL_APP_PASSWORD || process.env.EMAIL_PASS || "";
  // Gmail 16-character App Passwords are often copied with spaces (e.g. "abcd efgh ijkl mnop")
  const pass = String(rawPass).replace(/\s+/g, "");
  return { user, pass };
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE).trim().toLowerCase() === "true"
      : port === 465;

  return { host, port, secure };
}

function createTransporter() {
  const { user, pass } = getEmailCredentials();
  if (!user || !pass) {
    return null;
  }

  const { host, port, secure } = getSmtpConfig();

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function formatSmtpError(err) {
  const parts = [];
  if (err?.code) parts.push(`code=${err.code}`);
  if (err?.responseCode) parts.push(`smtpStatus=${err.responseCode}`);
  parts.push(`message=${err?.message || "Unknown SMTP error"}`);
  return parts.join(" | ");
}

async function sendEmail({ to, subject, text, html, attachments }) {
  const recipient = to ? String(to).trim() : "";
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    console.warn(`⚠️ [Email Skipped] Invalid or missing recipient address: "${to ?? ""}"`);
    throw new Error("A valid recipient email address is required.");
  }

  const { user, pass } = getEmailCredentials();
  if (!user || !pass) {
    console.error("⚠️ [Email Config Error] EMAIL_USER or EMAIL_APP_PASSWORD/EMAIL_PASS is missing in Backend/.env.");
    throw new Error("Email configuration is missing.");
  }

  const transporter = createTransporter();

  try {
    const mailOptions = {
      from: `"SmartFarm" <${user}>`,
      to: recipient,
      subject,
      text,
      html,
    };

    if (Array.isArray(attachments) && attachments.length > 0) {
      mailOptions.attachments = attachments;
    }

    const info = await transporter.sendMail(mailOptions);
    console.log(`📧 [Email Sent] To: ${recipient} | Subject: ${subject} | MessageId: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error(`❌ [Email Failed] To: ${recipient} | Subject: ${subject} | ${formatSmtpError(err)}`);
    throw err;
  }
}

async function verifyEmailConnection() {
  const { user, pass } = getEmailCredentials();
  if (!user || !pass) {
    throw new Error("Email configuration is missing: set EMAIL_USER and EMAIL_APP_PASSWORD in Backend/.env.");
  }

  const transporter = createTransporter();
  try {
    await transporter.verify();
    console.log(`✅ Gmail SMTP transporter verified for ${user}`);
    return true;
  } catch (err) {
    console.error(`❌ Gmail SMTP verification failed for ${user} | ${formatSmtpError(err)}`);
    throw err;
  }
}

module.exports = { sendEmail, verifyEmailConnection, getEmailCredentials, getSmtpConfig };
