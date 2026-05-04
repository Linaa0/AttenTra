const express         = require('express');
const protect         = require('../middleware/auth');
const BehaviorSession = require('../models/BehaviorSession');
const FocusSession    = require('../models/FocusSession');
const { buildFocusDNA } = require('../engine/focusIntelligence');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  try {
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 6); weekStart.setHours(0, 0, 0, 0);
    const prevWeekStart = new Date(weekStart); prevWeekStart.setDate(prevWeekStart.getDate() - 7);
    const prevWeekEnd   = new Date(weekStart); prevWeekEnd.setDate(prevWeekEnd.getDate() - 1); prevWeekEnd.setHours(23, 59, 59, 999);

    const [behaviorSessions, focusSessions, prevBehavior, prevFocus] = await Promise.all([
      BehaviorSession.find({ userId: req.user.id, startTime: { $gte: weekStart } }).sort({ startTime: 1 }),
      FocusSession.find({ userId: req.user.id, startedAt: { $gte: weekStart } }),
      BehaviorSession.find({ userId: req.user.id, startTime: { $gte: prevWeekStart, $lte: prevWeekEnd } }),
      FocusSession.find({ userId: req.user.id, startedAt: { $gte: prevWeekStart, $lte: prevWeekEnd } }),
    ]);

    const dna = buildFocusDNA(behaviorSessions, focusSessions);

    const totalScreenMinutes = behaviorSessions.reduce((s, b) => s + b.durationMinutes, 0);
    const totalAppSwitches   = behaviorSessions.reduce((s, b) => s + b.appSwitches, 0);
    const deepSessionCount   = focusSessions.filter(f => f.mode === 'deepflow' && f.completed).length;

    const prevScreenMinutes  = prevBehavior.reduce((s, b) => s + b.durationMinutes, 0);
    const prevAppSwitches    = prevBehavior.reduce((s, b) => s + b.appSwitches, 0);
    const prevDeepSessions   = prevFocus.filter(f => f.mode === 'deepflow' && f.completed).length;

    const screenTimeStr = totalScreenMinutes >= 60
      ? `${(totalScreenMinutes / 60).toFixed(1)}h`
      : `${totalScreenMinutes}m`;

    const fmt = (d, unit = '') => d === 0 ? `${d}${unit}` : `${d > 0 ? '↑' : '↓'} ${Math.abs(d)}${unit}`;
    const fmtTime = (d) => {
      if (d === 0) return '0 min';
      const abs = Math.abs(d);
      return `${d > 0 ? '↑' : '↓'} ${abs >= 60 ? `${(abs / 60).toFixed(1)}h` : `${abs} min`}`;
    };

    const latestLoop = behaviorSessions
      .filter(b => b.loopDetected)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    const PLATFORM_COLORS = { YouTube: '#ff0000', TikTok: '#ff0050', Instagram: '#833ab4', Twitter: '#1da1f2' };

    const chartData = (dna.weekBars || []).map((bar, i) => ({
      day:    ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] || 'D',
      level:  bar.score >= 70 ? 'High' : bar.score >= 40 ? 'Medium' : 'Low',
      height: Math.max(10, bar.score),
    }));

    const platforms = (dna.platformBreakdown || []).map(p => {
      const maxMin = dna.platformBreakdown[0]?.totalMinutes || 1;
      const h = Math.floor(p.totalMinutes / 60);
      const m = p.totalMinutes % 60;
      return {
        icon:    p.platform.slice(0, 2),
        iconBg:  PLATFORM_COLORS[p.platform] || '#7b3cff',
        name:    p.platform,
        time:    h > 0 ? `${h}h ${m}m` : `${m}m`,
        pct:     Math.round((p.totalMinutes / maxMin) * 100),
        color:   PLATFORM_COLORS[p.platform] || '#7b3cff',
      };
    });

    res.json({
      focusScore:        dna.focusScore || 0,
      focusScoreDelta:   fmt(dna.focusScore - 0, ' pts'),
      focusScoreUp:      true,
      screenTime:        screenTimeStr,
      screenTimeDelta:   fmtTime(totalScreenMinutes - prevScreenMinutes),
      screenTimeUp:      totalScreenMinutes <= prevScreenMinutes,
      appSwitches:       totalAppSwitches,
      appSwitchesDelta:  fmt(totalAppSwitches - prevAppSwitches),
      appSwitchesUp:     totalAppSwitches <= prevAppSwitches,
      deepSessions:      deepSessionCount,
      deepSessionsDelta: fmt(deepSessionCount - prevDeepSessions),
      deepSessionsUp:    deepSessionCount >= prevDeepSessions,
      alert: latestLoop ? {
        message: `Loop detected on ${latestLoop.platform}`,
        sub:     `${latestLoop.durationMinutes} min scroll session · ${latestLoop.repeatCycles} repeated cycles`,
      } : null,
      chartData,
      platforms,
      aiInsight: dna.insight || 'Keep building your focus habits!',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
