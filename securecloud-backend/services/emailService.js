const nodemailer = require('nodemailer');

/**
 * Create and configure Nodemailer transporter for Gmail SMTP
 * @returns {Object} Nodemailer transporter instance
 */
const createTransporter = () => {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT || '587', 10);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    console.warn('⚠️  Email credentials not configured. Email functionality will not work.');
    console.warn('   Set EMAIL_USER and EMAIL_PASS in .env file');
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
      user,
      pass,
    },
    tls: {
      // Do not fail on invalid certs for development
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
};

/**
 * Verify transporter configuration
 * @returns {Promise<boolean>} True if configuration is valid
 */
const verifyTransporter = async () => {
  const transporter = createTransporter();
  if (!transporter) return false;

  try {
    await transporter.verify();
    console.log('✅ Email service configured successfully');
    return true;
  } catch (error) {
    console.error('❌ Email service configuration error:', error.message);
    return false;
  }
};

/**
 * Send password reset email
 * @param {string} email - Recipient email address
 * @param {string} resetToken - Plain text reset token (not hashed)
 * @returns {Promise<boolean>} True if email sent successfully
 */
const sendPasswordResetEmail = async (email, resetToken) => {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('Email service not configured');
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetLink = `${frontendUrl}/reset-password/${resetToken}`;
  const from = process.env.EMAIL_FROM || `SecureCloud <${process.env.EMAIL_USER}>`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset Request</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <tr>
      <td style="background-color: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);">
        <!-- Header -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 32px;">
          <tr>
            <td style="text-align: center;">
              <div style="display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); border-radius: 12px;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                  <path d="M8 21h8M12 17v4"></path>
                </svg>
              </div>
            </td>
          </tr>
        </table>

        <!-- Title -->
        <h1 style="margin: 0 0 16px; font-size: 24px; font-weight: 700; color: #111827; text-align: center; letter-spacing: -0.02em;">
          Reset Your Password
        </h1>

        <!-- Message -->
        <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: #4b5563; text-align: center;">
          You requested to reset your password for your SecureCloud account. Click the button below to create a new password.
        </p>

        <!-- Reset Button -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 32px;">
          <tr>
            <td style="text-align: center;">
              <a href="${resetLink}" target="_blank" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: #ffffff; text-decoration: none; border-radius: 10px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px 0 rgba(59, 130, 246, 0.4);">
                Reset Password
              </a>
            </td>
          </tr>
        </table>

        <!-- Security Notice -->
        <div style="background-color: #fef3c7; border: 1px solid #fcd34d; border-radius: 10px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #92400e; display: flex; align-items: center; gap: 8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            Security Notice
          </p>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.8; color: #78350f;">
            <li>This link expires in <strong>15 minutes</strong> for your security</li>
            <li>If you didn't request this, please ignore this email</li>
            <li>Never share this link with anyone</li>
          </ul>
        </div>

        <!-- Alternative Link -->
        <p style="margin: 0 0 8px; font-size: 13px; color: #6b7280; text-align: center;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="margin: 0 0 24px; font-size: 12px; color: #3b82f6; text-align: center; word-break: break-all;">
          <a href="${resetLink}" target="_blank" style="color: #3b82f6; text-decoration: underline;">${resetLink}</a>
        </p>

        <!-- Divider -->
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">

        <!-- Footer -->
        <p style="margin: 0; font-size: 12px; color: #9ca3af; text-align: center;">
          This is an automated message from SecureCloud. Please do not reply to this email.
        </p>
        <p style="margin: 8px 0 0; font-size: 12px; color: #9ca3af; text-align: center;">
          &copy; ${new Date().getFullYear()} SecureCloud. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const textContent = `
Reset Your Password

You requested to reset your password for your SecureCloud account.

Click the link below to create a new password:
${resetLink}

Security Notice:
- This link expires in 15 minutes for your security
- If you didn't request this, please ignore this email
- Never share this link with anyone

If the link doesn't work, copy and paste it into your browser.

---
This is an automated message from SecureCloud. Please do not reply to this email.
&copy; ${new Date().getFullYear()} SecureCloud. All rights reserved.
  `.trim();

  try {
    const info = await transporter.sendMail({
      from,
      to: email,
      subject: 'Reset Your SecureCloud Password',
      text: textContent,
      html: htmlContent,
    });

    console.log(`📧 Password reset email sent to ${email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to send password reset email:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

/**
 * Send admin credentials email with temporary password
 * @param {string} email - Recipient email address
 * @param {string} name - Admin name
 * @param {string} tempPassword - Temporary password (plain text)
 * @returns {Promise<boolean>} True if email sent successfully
 */
const sendAdminCredentialsEmail = async (email, name, tempPassword) => {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('Email service not configured');
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const loginLink = `${frontendUrl}/login`;
  const from = process.env.EMAIL_FROM || `SecureCloud <${process.env.EMAIL_USER}>`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your SecureCloud Administrator Account</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <tr>
      <td style="background-color: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);">
        <!-- Header -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 32px;">
          <tr>
            <td style="text-align: center;">
              <div style="display: inline-flex; align-items; justify-content: center; width: 48px; height: 48px; background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); border-radius: 12px;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </div>
            </td>
          </tr>
        </table>

        <!-- Title -->
        <h1 style="margin: 0 0 16px; font-size: 24px; font-weight: 700; color: #111827; text-align: center; letter-spacing: -0.02em;">
          Your Administrator Account is Ready
        </h1>

        <!-- Message -->
        <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.6; color: #4b5563; text-align: center;">
          Hello <strong>${name}</strong>,<br>
          You have been granted administrator access to SecureCloud by the Super Admin.
        </p>

        <!-- Credentials Card -->
        <div style="background: linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%); border: 1px solid #e9d5ff; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <p style="margin: 0 0 16px; font-size: 14px; font-weight: 600; color: #5b21b6; text-align: center;">
            Your Login Credentials
          </p>
          
          <div style="margin-bottom: 12px;">
            <p style="margin: 0 0 4px; font-size: 12px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em;">Email</p>
            <p style="margin: 0; font-size: 16px; color: #111827; font-family: monospace;">${email}</p>
          </div>
          
          <div style="margin-bottom: 12px;">
            <p style="margin: 0 0 4px; font-size: 12px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em;">Temporary Password</p>
            <p style="margin: 0; font-size: 16px; color: #111827; font-family: monospace; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; word-break: break-all;">${tempPassword}</p>
          </div>
          
          <div>
            <p style="margin: 0 0 4px; font-size: 12px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em;">Login URL</p>
            <p style="margin: 0; font-size: 14px; color: #3b82f6;">
              <a href="${loginLink}" target="_blank" style="color: #3b82f6; text-decoration: underline;">${loginLink}</a>
            </p>
          </div>
        </div>

        <!-- Important Instructions -->
        <div style="background-color: #fef3c7; border: 1px solid #fcd34d; border-radius: 10px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #92400e; display: flex; align-items: center; gap: 8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            <strong>Important - Action Required</strong>
          </p>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; line-height: 2; color: #78350f;">
            <li>You <strong>must change your password</strong> on first login</li>
            <li>Save the temporary password above <strong>now</strong> - it won't be shown again</li>
            <li>Use the login link to access the Admin Dashboard</li>
            <li>Your new password must meet security requirements (8+ chars, uppercase, lowercase, number, special char)</li>
          </ul>
        </div>

        <!-- Login Button -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 32px;">
          <tr>
            <td style="text-align: center;">
              <a href="${loginLink}" target="_blank" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); color: #ffffff; text-decoration: none; border-radius: 10px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px 0 rgba(124, 58, 237, 0.4);">
                Access Admin Dashboard
              </a>
            </td>
          </tr>
        </table>

        <!-- Divider -->
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">

        <!-- Footer -->
        <p style="margin: 0; font-size: 12px; color: #9ca3af; text-align: center;">
          This is an automated message from SecureCloud. Please do not reply to this email.
        </p>
        <p style="margin: 8px 0 0; font-size: 12px; color: #9ca3af; text-align: center;">
          &copy; ${new Date().getFullYear()} SecureCloud. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const textContent = `
Your Administrator Account is Ready

Hello ${name},

You have been granted administrator access to SecureCloud by the Super Admin.

Your Login Credentials:
- Email: ${email}
- Temporary Password: ${tempPassword}
- Login URL: ${loginLink}

IMPORTANT - ACTION REQUIRED:
- You MUST change your password on first login
- Save the temporary password above NOW - it won't be shown again
- Use the login link to access the Admin Dashboard
- Your new password must meet security requirements (8+ chars, uppercase, lowercase, number, special char)

---
This is an automated message from SecureCloud. Please do not reply to this email.
© ${new Date().getFullYear()} SecureCloud. All rights reserved.
  `.trim();

  try {
    const info = await transporter.sendMail({
      from,
      to: email,
      subject: 'Your SecureCloud Administrator Account Credentials',
      text: textContent,
      html: htmlContent,
    });

    console.log(`📧 Admin credentials email sent to ${email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to send admin credentials email:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

module.exports = {
  createTransporter,
  verifyTransporter,
  sendPasswordResetEmail,
  sendAdminCredentialsEmail,
};