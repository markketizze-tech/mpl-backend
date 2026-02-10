const User = require('../models/User');

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({}, '-passwordHash').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.approveUser = async (req, res) => {
  try {
    const { uid } = req.body;
    const user = await User.findOne({ uid });
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.approved = true;
    await user.save();
    res.json({ message: 'User approved', user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.rejectUser = async (req, res) => {
  try {
    const { uid } = req.body;
    const user = await User.findOne({ uid });
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.approved = false;
    await user.save();
    res.json({ message: 'User approval revoked' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};