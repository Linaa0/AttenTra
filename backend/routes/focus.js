const express      = require('express');
const protect      = require('../middleware/auth');
const FocusSession = require('../models/FocusSession');
const Mission      = require('../models/Mission');
const User         = require('../models/User');
 
const router = express.Router();
router.use(protect);
 
// XP per focus mode (matches prototype XP pills)
const XP_MAP = { pomodoro: 200, deepflow: 350, custom: 100 };

// level 0=seed, 1=sprout, 2=sapling, 3=tree
const PLANT_LEVELS = [0, 200, 600, 1200];
const PLANT_NAMES  = ['Seed', 'Sprout', 'Sapling', 'Tree '];

// Called when user taps ▶ Start Session on Focus screen
router.post('/start', async (req, res) => {
  try {
    const { mode = 'pomodoro', durationMinutes } = req.body;
    const duration = durationMinutes || (mode === 'pomodoro' ? 25 : mode === 'deepflow' ? 50 : 25);
 
    const session = await FocusSession.create({
      userId: req.user.id,
      mode,
      durationMinutes: duration,
      startedAt: new Date(),
    });
 
    res.status(201).json({ sessionId: session._id, mode, durationMinutes: duration });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Called when user taps ▶ Start Session on Focus screen
router.post('/start', async (req, res) => {
  try {
    const { mode = 'pomodoro', durationMinutes } = req.body;
    const duration = durationMinutes || (mode === 'pomodoro' ? 25 : mode === 'deepflow' ? 50 : 25);
 
    const session = await FocusSession.create({
      userId: req.user.id,
      mode,
      durationMinutes: duration,
      startedAt: new Date(),
    });
 
    res.status(201).json({ sessionId: session._id, mode, durationMinutes: duration });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Called when user taps End & Save or timer completes

router.post('/end', async (req, res) => {
  try {
    const { sessionId, actualMinutes, completed } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });
 
    const session = await FocusSession.findOne({ _id: sessionId, userId: req.user.id });
    if (!session) return res.status(404).json({ error: 'Session not found' });
 
    session.actualMinutes = actualMinutes || 0;
    session.completed     = !!completed;
    session.endedAt       = new Date();
    session.xpEarned      = session.completed ? XP_MAP[session.mode] || 100 : Math.round((actualMinutes / session.durationMinutes) * (XP_MAP[session.mode] || 100));
    await session.save();
 
    // Update user stats
    const user = await User.findById(req.user.id);
    user.xp                += session.xpEarned;
    user.plantXP           += session.xpEarned;
    user.totalFocusMinutes += session.actualMinutes;
    user.totalSessions     += 1;
    if (session.mode === 'deepflow' && session.completed) user.deepSessions += 1;
 
    // Update plant level
    let newPlantLevel = 0;
    for (let i = PLANT_LEVELS.length - 1; i >= 0; i--) {
      if (user.plantXP >= PLANT_LEVELS[i]) { newPlantLevel = i; break; }
    }
    user.plantLevel = newPlantLevel;
 // Update streak
    const today     = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    const last      = user.lastActiveDate ? new Date(user.lastActiveDate).toDateString() : null;
    if (last === yesterday)   user.streak += 1;
    else if (last !== today)  user.streak  = 1;
    user.lastActiveDate = new Date();
 
    // Recalculate focus score (capped 0-100)
    user.focusScore = Math.min(100, Math.max(0,
      Math.round(50 + (user.totalFocusMinutes / 180))
    ));
 
    await user.save();
 
    // Update focus timer mission progress (if active)
    const focusMission = await Mission.findOne({
      userId: req.user.id,
      triggerType: 'focus_timer',
      status: 'active',
    });

    if (focusMission) {
      focusMission.progressCurrent = Math.min(
        focusMission.progressTarget,
        focusMission.progressCurrent + session.actualMinutes
      );
      if (focusMission.progressCurrent >= focusMission.progressTarget) {
        focusMission.status = 'completed';
        focusMission.completedAt = new Date();
      }
      await focusMission.save();
    }
 
    res.json({
      xpEarned:   session.xpEarned,
      totalXP:    user.xp,
      streak:     user.streak,
      plantLevel: user.plantLevel,
      plantName:  PLANT_NAMES[user.plantLevel],
      focusScore: user.focusScore,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/stats', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
 
    const todaySessions = await FocusSession.find({
      userId: req.user.id,
      startedAt: { $gte: todayStart },
      completed: true,
    }).sort({ actualMinutes: -1 });
 
    const completed  = todaySessions.length;
    const bestMinutes = todaySessions[0]?.actualMinutes || 0;
    const bestStr     = bestMinutes >= 60
      ? `${Math.floor(bestMinutes/60)}h ${bestMinutes%60}m`
      : `${bestMinutes}m`;
 
    res.json({
      completed,
      todaysBest: bestStr,
      plantLevel: user.plantLevel,
      plantName:  PLANT_NAMES[user.plantLevel],
      plantXP:    user.plantXP,
      nextLevelXP: PLANT_LEVELS[Math.min(user.plantLevel + 1, PLANT_LEVELS.length - 1)],
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
 
module.exports = router;
 