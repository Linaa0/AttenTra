const express          = require('express');
const protect          = require('../middleware/auth');
const BehaviorSession  = require('../models/BehaviorSession');
const Mission          = require('../models/Mission');
const User             = require('../models/User');
const { analyzeSession } = require('../engine/focusIntelligence');

const router = express.Router();
router.use(protect);

router.post('/', async (req, res) => {
  try {
    const { platform, durationMinutes, swipeCount, appSwitches, touchIntensity, repeatCycles, startTime } = req.body;

    if (!platform || !durationMinutes || !startTime)
      return res.status(400).json({ error: 'platform, durationMinutes, startTime are required' });

    const user     = await User.findById(req.user.id);
    const hasTeam  = !!user.teamId;
    const analysis = analyzeSession({ platform, durationMinutes, swipeCount, appSwitches, touchIntensity, repeatCycles }, hasTeam);

    const session = await BehaviorSession.create({
      userId:           req.user.id,
      platform,
      durationMinutes,
      swipeCount:       swipeCount      || 0,
      appSwitches:      appSwitches     || 0,
      touchIntensity:   touchIntensity  || 0,
      repeatCycles:     repeatCycles    || 0,
      distractionScore: analysis.distractionScore,
      loopDetected:     analysis.loopDetected,
      missionTriggered: analysis.shouldTrigger,
      startTime:        new Date(startTime),
      endTime:          new Date(),
    });

    let triggeredMission = null;
    if (analysis.shouldTrigger && analysis.mission) {
      const { emoji, title, description, xp, progressTarget, progressUnit, triggerType, expiresAt } = analysis.mission;
      triggeredMission = await Mission.create({
        userId:            req.user.id,
        behaviorSessionId: session._id,
        teamId:            hasTeam ? user.teamId : undefined,
        emoji, title, description,
        xpReward:        xp || 120,
        progressCurrent: 0,
        progressTarget,
        progressUnit,
        triggerType,
        expiresAt,
        category: 'daily',
      });
    }

    res.status(201).json({
      session: {
        id:               session._id,
        distractionScore: session.distractionScore,
        loopDetected:     session.loopDetected,
        missionTriggered: session.missionTriggered,
      },
      detectionCard: analysis.loopDetected ? {
        title: `Loop detected on ${platform}`,
        sub:   `${durationMinutes} min scroll session · ${repeatCycles || 0} repeated cycles`,
      } : null,
      mission: triggeredMission ? {
        id:          triggeredMission._id,
        emoji:       triggeredMission.emoji,
        title:       triggeredMission.title,
        description: triggeredMission.description,
        xpReward:    triggeredMission.xpReward,
        expiresAt:   triggeredMission.expiresAt,
      } : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const sessions = await BehaviorSession.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
