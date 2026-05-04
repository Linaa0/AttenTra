// ─── Constants ────────────────────────────────────────────────────────────────

const HIGH_RISK_PLATFORMS = ['TikTok', 'Instagram', 'YouTube', 'Twitter'];

const THRESHOLDS = {
  durationMinutes: 5,
  swipeCount:      20,
  appSwitches:     3,
  touchIntensity:  15,
  repeatCycles:    2,
};

const XP = {
  pomodoro:       200,
  app_switch:     150,
  deep_session:   350,
  streak_weekly:  500,
  morning_checkin: 50,
  behavior_reset: 120,
  team:           250,
};

// ─── Mission Templates ────────────────────────────────────────────────────────

const BEHAVIOR_RESET_MISSIONS = [
  {
    emoji: 'user',
    title: 'Take a reset break',
    description: 'Close the app. Walk 30 steps or stretch for 60 seconds.',
    xp: XP.behavior_reset, target: 1, unit: 'completed',
  },
  {
    emoji: 'eye',
    title: 'Scan something natural',
    description: 'Point your camera at a plant or outdoor view for 10 seconds.',
    xp: XP.behavior_reset, target: 1, unit: 'completed',
  },
  {
    emoji: 'edit-3',
    title: 'Write your next task',
    description: 'Type one sentence: what will you do in the next 30 minutes?',
    xp: XP.behavior_reset, target: 1, unit: 'completed',
  },
  {
    emoji: 'book-open',
    title: 'Quick focus quiz',
    description: 'Answer 3 questions to earn your reset reward.',
    xp: XP.behavior_reset + 30, target: 3, unit: 'questions',
  },
];

const TEAM_MISSION = {
  emoji: 'users',
  title: 'Team check-in',
  description: 'All members complete one mission today to grow your shared garden.',
  xp: XP.team, target: 1, unit: 'completed',
};

// ─── Daily / Weekly Seeds (auto-seeded per user) ──────────────────────────────

const DAILY_MISSION_SEEDS = [
  { emoji: 'zap',      title: 'Focus for 25 minutes',      description: 'Complete one uninterrupted Pomodoro session',  xp: XP.pomodoro,        target: 25, unit: 'min',      triggerType: 'focus_timer',    category: 'daily' },
  { emoji: 'target',   title: 'Avoid app switching',        description: 'Stay in one app for 15+ minutes',              xp: XP.app_switch,      target: 3,  unit: 'completed', triggerType: 'app_switch',     category: 'daily' },
  { emoji: 'activity', title: 'Complete 3 deep sessions',   description: 'Reach flow state in all 3 sessions today',     xp: XP.deep_session,    target: 3,  unit: 'sessions',  triggerType: 'deep_session',   category: 'daily' },
  { emoji: 'sun',      title: 'Morning check-in',           description: 'Log your first session before 10am',           xp: XP.morning_checkin, target: 1,  unit: 'completed', triggerType: 'morning_checkin',category: 'daily' },
];

const WEEKLY_MISSION_SEEDS = [
  { emoji: 'trending-up', title: 'Weekly Warrior', description: 'Focus every day this week', xp: XP.streak_weekly, target: 7, unit: 'days', triggerType: 'streak', category: 'weekly' },
];

// ─── Core Logic ───────────────────────────────────────────────────────────────

function computeDistractionScore({ platform, durationMinutes, swipeCount, appSwitches, touchIntensity, repeatCycles }) {
  let score = 0;
  if (HIGH_RISK_PLATFORMS.includes(platform))              score += 25;
  if (durationMinutes > THRESHOLDS.durationMinutes)        score += 20;
  if (swipeCount      > THRESHOLDS.swipeCount)             score += 20;
  if (appSwitches     > THRESHOLDS.appSwitches)            score += 15;
  if (touchIntensity  > THRESHOLDS.touchIntensity)         score += 10;
  if ((repeatCycles || 0) >= THRESHOLDS.repeatCycles)      score += 10;
  return Math.min(score, 100);
}

function selectMission(distractionScore, hasTeam) {
  if (hasTeam && Math.random() < 0.15) {
    return { ...TEAM_MISSION, triggerType: 'team', category: 'daily' };
  }
  const idx = distractionScore >= 80 ? 0
            : distractionScore >= 65 ? 1
            : distractionScore >= 50 ? Math.floor(Math.random() * 2) + 2
            : 3;
  const t = BEHAVIOR_RESET_MISSIONS[Math.min(idx, BEHAVIOR_RESET_MISSIONS.length - 1)];
  return { ...t, triggerType: 'behavior_reset', category: 'daily' };
}

/**
 * analyzeSession — called by POST /api/sessions and POST /api/demo/trigger
 * @param {Object} data  - { platform, durationMinutes, swipeCount, appSwitches, touchIntensity, repeatCycles }
 * @param {boolean} hasTeam
 */
function analyzeSession(data, hasTeam = false) {
  const distractionScore = computeDistractionScore(data);
  const loopDetected     = (data.repeatCycles || 0) >= THRESHOLDS.repeatCycles;
  const shouldTrigger    = distractionScore >= 50;

  if (!shouldTrigger) {
    return { distractionScore, loopDetected, shouldTrigger: false, mission: null };
  }

  const template = selectMission(distractionScore, hasTeam);
  return {
    distractionScore,
    loopDetected,
    shouldTrigger: true,
    mission: {
      ...template,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  };
}

/**
 * buildFocusDNA — called by GET /api/insights
 * Aggregates behavior + focus sessions into the Insights screen data.
 */
function buildFocusDNA(behaviorSessions, focusSessions) {
  if (!behaviorSessions?.length && !focusSessions?.length) {
    return {
      focusScore: 0,
      totalFocusMinutes: 0,
      avgDistractionScore: 0,
      topPlatform: null,
      peakFocusHour: null,
      insight: 'No data yet. Start a focus session to build your profile.',
    };
  }

  const avgDistraction = behaviorSessions.length
    ? Math.round(behaviorSessions.reduce((s, b) => s + b.distractionScore, 0) / behaviorSessions.length)
    : 0;

  // Platform breakdown
  const platformMap = {};
  behaviorSessions.forEach((b) => {
    if (!platformMap[b.platform]) platformMap[b.platform] = { totalMinutes: 0, count: 0, totalScore: 0 };
    platformMap[b.platform].totalMinutes += b.durationMinutes;
    platformMap[b.platform].count        += 1;
    platformMap[b.platform].totalScore   += b.distractionScore;
  });
  const platformBreakdown = Object.entries(platformMap)
    .map(([platform, d]) => ({
      platform,
      totalMinutes: d.totalMinutes,
      avgScore: Math.round(d.totalScore / d.count),
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);

  const topPlatform = platformBreakdown[0]?.platform || null;

  // Focus metrics
  const totalFocusMinutes = focusSessions.reduce((s, f) => s + (f.actualMinutes || 0), 0);
  const deepSessionCount  = focusSessions.filter((f) => f.mode === 'deepflow' && f.completed).length;

  // Peak focus hour
  const hourBuckets = {};
  focusSessions.forEach((f) => {
    const h = new Date(f.startedAt).getHours();
    hourBuckets[h] = (hourBuckets[h] || 0) + (f.actualMinutes || 0);
  });
  const peakFocusHour = Object.keys(hourBuckets).length
    ? parseInt(Object.entries(hourBuckets).sort((a, b) => b[1] - a[1])[0][0])
    : null;

  // Focus score: reward focus time, penalise distraction
  const focusScore = Math.max(0, Math.min(100,
    Math.round(50 + totalFocusMinutes / 3 - avgDistraction / 2)
  ));

  // 7-day distraction chart
  const today = new Date();
  const weekBars = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (6 - i));
    const dayStr   = day.toDateString();
    const sessions = behaviorSessions.filter((b) => new Date(b.startTime).toDateString() === dayStr);
    const avg      = sessions.length
      ? Math.round(sessions.reduce((s, b) => s + b.distractionScore, 0) / sessions.length)
      : 0;
    return { day: ['S','M','T','W','T','F','S'][day.getDay()], score: avg };
  });

  // AI insight
  let insight = '';
  if (peakFocusHour !== null) {
    insight += `Your focus peaks between ${peakFocusHour}–${peakFocusHour + 2}${peakFocusHour + 2 < 12 ? 'am' : 'pm'}. `;
  }
  if (topPlatform) insight += `${topPlatform} is your biggest distraction. `;
  insight += avgDistraction >= 70
    ? 'Schedule your hardest tasks before opening social apps.'
    : avgDistraction >= 40
    ? 'Keep missions going to push your score higher.'
    : 'Excellent focus habits this week. Maintain your streak!';

  return {
    focusScore,
    totalFocusMinutes,
    deepSessionCount,
    avgDistractionScore: avgDistraction,
    topPlatform,
    peakFocusHour,
    platformBreakdown,
    weekBars,
    insight: insight.trim(),
  };
}

function getDailyMissionSeeds()  { return DAILY_MISSION_SEEDS; }
function getWeeklyMissionSeeds() { return WEEKLY_MISSION_SEEDS; }

module.exports = { analyzeSession, buildFocusDNA, getDailyMissionSeeds, getWeeklyMissionSeeds };
