/**
 * POST /api/demo/trigger
 * No auth required. Runs the real distraction engine against a simulated
 * 30-second YouTube scroll session and returns the triggered mission.
 * Used exclusively for the live product demo.
 */
const express = require('express');
const { analyzeSession } = require('../engine/focusIntelligence');

const router = express.Router();

router.post('/trigger', (req, res) => {
  try {
    const analysis = analyzeSession(
      {
        platform:        'YouTube',
        durationMinutes: 1,
        swipeCount:      60,   // ~2 swipes/sec
        appSwitches:     4,
        touchIntensity:  80,
        repeatCycles:    2,    // triggers loop detection
      },
      false
    );

    const mission = analysis.shouldTrigger && analysis.mission
      ? {
          id:          'demo-mission-001',
          emoji:       analysis.mission.emoji,
          title:       analysis.mission.title,
          description: analysis.mission.description,
          xpReward:    analysis.mission.xp || 120,
          expiresIn:   '10 minutes',
        }
      : {
          id:          'demo-mission-001',
          emoji:       'edit-3',
          title:       'Write your next task',
          description: 'Type one sentence: what will you do in the next 30 minutes?',
          xpReward:    120,
          expiresIn:   '10 minutes',
        };

    res.json({
      detectionCard: {
        title:            'Loop detected on YouTube',
        sub:              '30 sec scroll session · 2 repeated cycles',
        distractionScore: analysis.distractionScore,
        loopDetected:     analysis.loopDetected,
      },
      mission,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
