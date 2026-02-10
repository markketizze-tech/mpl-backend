
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/emailService');

exports.signup = async (req, res) => {
  try {
    const { email, password, username } = req.body;

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(400).json({ error: 'Email or Username already taken' });

    // 1. Create User in memory/DB first
    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const uid = crypto.randomUUID();

    const user = new User({
      uid,
      email,
      username,
      passwordHash,
      verificationToken,
      displayName: username,
      style: { layoutMode: 'list', fontFamily: 'Inter', backgroundColor: '#ffffff', textColor: '#000000' }
    });

    // 2. Try to send email BEFORE final success
    // If SendGrid fails here, we catch it and inform the user immediately
    try {
        await sendVerificationEmail(email, verificationToken);
        await user.save();
        res.status(201).json({ message: 'User created. Please verify your email.', user: { uid, email, username } });
    } catch (emailErr) {
        console.error("Critical Signup Failure: Email could not be sent.", emailErr.message);
        return res.status(500).json({ 
            error: 'Could not send verification email. Please check your SMTP settings or verify your Sender Identity in SendGrid.',
            details: emailErr.message 
        });
    }

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.emailVerified) {
        return res.status(403).json({ 
            error: 'Email not verified.', 
            needsVerification: true,
            email: user.email 
        });
    }

    const token = jwt.sign({ uid: user.uid, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    const user = await User.findOne({ verificationToken: token });

    if (!user) return res.status(400).json({ error: 'Invalid or expired verification token' });

    user.emailVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully. You can now login.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ message: 'If that email exists, we have sent a reset link.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; 

    await user.save();
    
    await sendPasswordResetEmail(email, resetToken);

    res.json({ message: 'If that email exists, we have sent a reset link.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ error: 'Password reset token is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    
    await user.save();

    res.json({ message: 'Password has been reset successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.testEmail = async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: 'Email query parameter is required' });
    
    console.log(`[TEST] Triggering test email to: ${email}`);
    await sendVerificationEmail(email, 'test-token-' + Date.now());
    
    res.json({ 
      success: true, 
      message: `Test email sent to ${email}. Check your inbox and spam folder.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMe = async (req, res) => {
    res.json(req.user);
};
