const express = require('express');
const protect = require('../middleware/auth');
const Team = require('../models/Team');
const User = require('../models/User');

const router = express.Router();
router.use(protect);

router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Team name is required' });

    const existing = await Team.findOne({ name });
    if (existing) return res.status(409).json({ error: 'Team name already exists' });

    const team = await Team.create({
      name,
      members: [req.user.id],
      totalCredits: 0
    });

    const user = await User.findById(req.user.id);
    user.teamId = team._id;
    await user.save();

    res.status(201).json(team);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/my', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId) return res.status(404).json({ error: 'Not in a team' });

    const team = await Team.findById(user.teamId).populate('members', 'username xp credits');
    res.json(team);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/leaderboard', async (req, res) => {
  try {
    const teams = await Team.find().sort({ totalCredits: -1 }).limit(10);
    res.json(teams);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/leave', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.teamId) return res.status(400).json({ error: 'Not in a team' });

    const team = await Team.findById(user.teamId);
    team.members = team.members.filter(id => id.toString() !== user._id.toString());
    await team.save();

    user.teamId = null;
    await user.save();

    res.json({ message: 'Successfully left the team' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
