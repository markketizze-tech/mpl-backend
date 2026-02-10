
const nodemailer = require('nodemailer');

// Configure transporter using environment variables
// Note: SendGrid requires you to verify your 'From' email or domain in their dashboard.
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '465'),
  secure: process.env.SMTP_PORT === '465', 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

exports.sendVerificationEmail = async (email, token) => {
  // Use HashRouter compatible link
  const url = `${process.env.FRONTEND_URL}/#/verify-email?token=${token}`;
  
  console.log(`[EMAIL SERVICE] Attempting to send verification to: ${email}`);
  console.log(`[EMAIL SERVICE] Link generated: ${url}`);

  try {
    const info = await transporter.sendMail({
      // IMPORTANT: This email MUST be verified in your SendGrid "Sender Identity" settings
      from: `"MyProfileLink" <noreply@myprofilelink.in>`, 
      to: email,
      subject: "Verify your email - MyProfileLink",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #7c3aed; text-align: center;">Welcome to MyProfileLink!</h2>
          <p style="text-align: center; color: #555;">Please verify your email address to activate your account and start building your bio page.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #7c3aed; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">Verify Email Address</a>
          </div>
          <p style="text-align: center; font-size: 12px; color: #999;">If the button doesn't work, copy and paste this link: <br/> ${url}</p>
        </div>
      `,
    });
    console.log('[EMAIL SERVICE] Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('[EMAIL SERVICE ERROR] Failed to send email via SendGrid:');
    console.error(error.message);
    if (error.message.includes('Sender Identity')) {
      console.error('TIP: You need to verify "noreply@myprofilelink.in" in your SendGrid dashboard.');
    }
    throw error; // Propagate to controller
  }
};

exports.sendPasswordResetEmail = async (email, token) => {
  const url = `${process.env.FRONTEND_URL}/#/reset-password?token=${token}`;
  
  try {
    await transporter.sendMail({
      from: `"MyProfileLink" <noreply@myprofilelink.in>`,
      to: email,
      subject: "Reset your password - MyProfileLink",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #1f2937; text-align: center;">Reset Password Request</h2>
          <p style="text-align: center; color: #555;">You requested to reset your password. Click the link below to set a new one. This link expires in 1 hour.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #1f2937; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Reset Password</a>
          </div>
          <p style="text-align: center; font-size: 12px; color: #999;">If you didn't request this, please ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('[EMAIL SERVICE ERROR] Reset email failed:', error.message);
    throw error;
  }
};
