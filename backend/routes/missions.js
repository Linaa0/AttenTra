const express = require('express');
const protect = require('../middleware/auth');
const Mission = require('../models/Mission');
const User    = require('../models/User');
const Team    = require('../models/Team');
const { getDailyMissionSeeds, getWeeklyMissionSeeds } = require('../engine/focusIntelligence');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  try {
    const { category, status } = req.query;

    await Mission.updateMany(
      { userId: req.user.id, status: 'active', expiresAt: { $lt: new Date() } },
      { status: 'expired' }
    );

    const filter = { userId: req.user.id };
    if (category) filter.category = category;
    filter.status = status ? status : { $in: ['active', 'completed'] };

    const missions = await Mission.find(filter).sort({ status: 1, createdAt: -1 });

    res.json(missions.map(m => ({
      _id:             m._id,
      icon:            m.icon || 'zap',
      title:           m.title,
      description:     m.description,
      category:        m.category,
      frequency:       m.frequency,
      xpReward:        m.xpReward,
      progressCurrent: m.progressCurrent,
      progressTarget:  m.progressTarget,
      progressUnit:    m.progressUnit,
      progressPct:     Math.round((m.progressCurrent / m.progressTarget) * 100),
      status:          m.status,
      completedAt:     m.completedAt,
      expiresAt:       m.expiresAt,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/seed-daily', async (req, res) => {
  try {
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999);

    const existing = await Mission.findOne({ userId: req.user.id, category: 'daily', createdAt: { $gte: todayStart } });
    if (existing) return res.json({ message: 'Already seeded today', seeded: 0 });

    const seeds = getDailyMissionSeeds().map(m => ({
      userId:         req.user.id,
      icon:           m.emoji,
      title:          m.title,
      description:    m.description,
      category:       m.category,
      xpReward:       m.xp,
      progressTarget: m.target,
      progressUnit:   m.unit,
      triggerType:    m.triggerType,
      expiresAt:      todayEnd,
    }));
    await Mission.insertMany(seeds);
    res.json({ message: 'Daily missions seeded', seeded: seeds.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/progress', async (req, res) => {
  try {
    const { increment } = req.body;
    const mission = await Mission.findOne({ _id: req.params.id, userId: req.user.id });
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    if (mission.status !== 'active') return res.status(400).json({ error: `Mission is ${mission.status}` });

    mission.progressCurrent = Math.min(mission.progressTarget, mission.progressCurrent + (increment || 1));
    if (mission.progressCurrent >= mission.progressTarget) {
      mission.status      = 'completed';
      mission.completedAt = new Date();
    }
    await mission.save();

    res.json({
      progressCurrent: mission.progressCurrent,
      progressPct:     Math.round((mission.progressCurrent / mission.progressTarget) * 100),
      status:          mission.status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/activate', async (req, res) => {
  try {
    const mission = await Mission.findOne({ _id: req.params.id, userId: req.user.id });
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    if (mission.status !== 'active') { mission.status = 'active'; await mission.save(); }
    res.json({ message: 'Mission activated', mission });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/complete', async (req, res) => {
  try {
    const mission = await Mission.findOne({ _id: req.params.id, userId: req.user.id });
    if (!mission)                                        return res.status(404).json({ error: 'Mission not found' });
    if (mission.status !== 'active')                     return res.status(400).json({ error: `Mission is already ${mission.status}` });
    if (mission.expiresAt && new Date() > mission.expiresAt) return res.status(400).json({ error: 'Mission has expired' });

    mission.status          = 'completed';
    mission.completedAt     = new Date();
    mission.progressCurrent = mission.progressTarget;
    await mission.save();

    const user      = await User.findById(req.user.id);
    user.xp        += mission.xpReward;
    const today     = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    const last      = user.lastActiveDate ? new Date(user.lastActiveDate).toDateString() : null;
    if (last === yesterday) user.streak += 1;
    else if (last !== today) user.streak = 1;
    user.lastActiveDate = new Date();
    await user.save();

    if (mission.triggerType === 'team' && mission.teamId) {
      const team = await Team.findById(mission.teamId);
      if (team) {
        team.totalXP           += mission.xpReward;
        team.completedMissions += 1;
        team.gardenHealth       = Math.min(100, team.gardenHealth + 5);
        await team.save();
      }
    }

    res.json({ message: 'Mission complete! 🎉', xpEarned: mission.xpReward, totalXP: user.xp, streak: user.streak });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
