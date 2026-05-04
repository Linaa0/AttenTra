const express  = require('express');
const jwt      = require('jsonwebtoken');
const crypto   = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User     = require('../models/User');
const Mission  = require('../models/Mission');
const { getDailyMissionSeeds, getWeeklyMissionSeeds } = require('../engine/focusIntelligence');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const router       = express.Router();

const signToken = (id, username) =>
  jwt.sign({ id, username }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const seedMissions = async (userId) => {
  const todayEnd  = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const weekEnd   = new Date(); weekEnd.setDate(weekEnd.getDate() + (7 - weekEnd.getDay())); weekEnd.setHours(23, 59, 59, 999);
  const toDoc = (m, exp) => ({
    userId, icon: m.emoji, title: m.title, description: m.description,
    category: m.category, xpReward: m.xp, progressTarget: m.target,
    progressUnit: m.unit, triggerType: m.triggerType, expiresAt: exp,
  });
  await Mission.insertMany([
    ...getDailyMissionSeeds().map(m => toDoc(m, todayEnd)),
    ...getWeeklyMissionSeeds().map(m => ({ ...toDoc(m, weekEnd), frequency: 'weekly' })),
  ]);
};

const userPayload = (u) => ({
  id: u._id, username: u.username, firstName: u.firstName,
  avatarInitials: u.avatarInitials, xp: u.xp, streak: u.streak,
  focusScore: u.focusScore,
});

router.post('/signup', async (req, res) => {
  try {
    const { username, firstName, email, password } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ error: 'username, email, and password are required' });
    if (await User.findOne({ $or: [{ email }, { username }] }))
      return res.status(409).json({ error: 'Username or email already exists' });

    const user = await User.create({
      username, email, password,
      firstName:      firstName || username,
      avatarInitials: (firstName || username).slice(0, 2).toUpperCase(),
    });
    await seedMissions(user._id);

    res.status(201).json({ message: 'Account created', token: signToken(user._id, user.username), user: userPayload(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ error: 'Invalid email or password' });

    res.json({ message: 'Login successful', token: signToken(user._id, user.username), user: userPayload(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'idToken is required' });

    const ticket  = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
    const { email, sub: googleId, name, given_name } = ticket.getPayload();

    let user = await User.findOne({ email });
    if (!user) {
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      user = await User.create({
        username, email, googleId,
        password:       crypto.randomBytes(16).toString('hex'),
        firstName:      given_name || name,
        avatarInitials: (given_name || name || username).slice(0, 2).toUpperCase(),
      });
      await seedMissions(user._id);
    } else if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    res.json({ message: 'Google login successful', token: signToken(user._id, user.username), user: userPayload(user) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to authenticate with Google' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetCode       = crypto.createHash('sha256').update(resetCode).digest('hex');
    user.resetCodeExpiry = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    console.log(`Reset code for ${email}: ${resetCode}`);
    res.json({ message: 'Reset code sent to email' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword)
      return res.status(400).json({ error: 'Email, code, and new password are required' });

    const user = await User.findOne({
      email,
      resetCode:       crypto.createHash('sha256').update(code.toString()).digest('hex'),
      resetCodeExpiry: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ error: 'Invalid or expired reset code' });

    user.password        = newPassword;
    user.resetCode       = undefined;
    user.resetCodeExpiry = undefined;
    await user.save();

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
