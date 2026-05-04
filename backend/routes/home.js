const express         = require('express');
const protect         = require('../middleware/auth');
const User            = require('../models/User');
const Mission         = require('../models/Mission');
const BehaviorSession = require('../models/BehaviorSession');
const FocusSession    = require('../models/FocusSession');

const router = express.Router();
router.use(protect);

router.get('/stats', async (req, res) => {
  try {
    const user       = await User.findById(req.user.id);
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999);

    const [todaySessions, behaviorToday, recentFocus, recentMissions] = await Promise.all([
      FocusSession.find({ userId: req.user.id, startedAt: { $gte: todayStart, $lte: todayEnd } }),
      BehaviorSession.find({ userId: req.user.id, startTime: { $gte: todayStart, $lte: todayEnd } }),
      FocusSession.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(3),
      Mission.find({ userId: req.user.id, status: 'completed' }).sort({ completedAt: -1 }).limit(3),
    ]);

    const totalMinutes    = todaySessions.reduce((s, f) => s + (f.actualMinutes || 0), 0);
    const completedToday  = todaySessions.filter(f => f.completed).length;
    const deepSessions    = todaySessions.filter(f => f.mode === 'deepflow' && f.completed).length;
    const appSwitches     = behaviorToday.reduce((s, b) => s + b.appSwitches, 0);

    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    const activity = [
      ...recentFocus.map(f => ({
        title: f.completed ? 'Focus session completed' : 'Focus session saved',
        meta:  `${f.actualMinutes} min · ${f.mode}`,
        color: '#7b3cff',
        time:  f.endedAt || f.updatedAt,
      })),
      ...recentMissions.map(m => ({
        title: `Mission completed: ${m.title}`,
        meta:  `+${m.xpReward} XP`,
        color: '#00d4ff',
        time:  m.completedAt,
      })),
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5);

    res.json({
      focusScore:     user.focusScore,
      timeFocused:    h > 0 ? `${h}h ${m}m` : `${m}m`,
      sessions:       completedToday,
      streak:         user.streak,
      appSwitches,
      deepSessions,
      recentActivity: activity,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
