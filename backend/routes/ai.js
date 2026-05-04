const express = require('express');
const protect = require('../middleware/auth');

// Try to load AI module, fallback gracefully if not installed
let aiModuleAvailable = false;
let aiModule = null;

try {
    aiModule = require('attentra-ai-logic');
    aiModuleAvailable = true;
    console.log('✓ AI module loaded successfully');
} catch (err) {
    console.warn('⚠️  AI module not found. Install with: cd backend && npm install ../AI --save');
    console.warn('   AI endpoints will return fallback responses.');
}

const BehaviorSession = require('../models/BehaviorSession');
const FocusSession = require('../models/FocusSession');
const User = require('../models/User');
const { buildFocusDNA } = require('../engine/focusIntelligence');

const router = express.Router();
router.use(protect);

/**
 * POST /api/ai/track-behavior
 * Track user behavior for ML training
 */
router.post('/track-behavior', async (req, res) => {
    try {
        const { activityType, duration, focusScore, metadata } = req.body;

        // Validate input
        if (!activityType || duration === undefined) {
            return res.status(400).json({ error: 'activityType and duration are required' });
        }

        // Store behavior in database
        const behaviorSession = await BehaviorSession.create({
            userId: req.user.id,
            platform: metadata?.platform || 'Other',
            durationMinutes: Math.round(duration / 60000),
            swipeCount: metadata?.swipeCount || 0,
            appSwitches: metadata?.appSwitches || 0,
            touchIntensity: metadata?.touchIntensity || 0,
            repeatCycles: metadata?.repeatCycles || 0,
            distractionScore: Math.round((1 - (focusScore || 0.5)) * 100),
            startTime: new Date(Date.now() - duration),
            endTime: new Date()
        });

        // Get recent behavior for analysis
        const recentBehavior = await BehaviorSession.find({ userId: req.user.id })
            .sort({ startTime: -1 })
            .limit(10);

        // Calculate simple analysis
        const avgFocusScore = recentBehavior.reduce((sum, b) =>
            sum + (100 - b.distractionScore) / 100, 0) / recentBehavior.length;

        res.json({
            success: true,
            tracked: true,
            analysis: {
                averageFocusScore: avgFocusScore.toFixed(2),
                totalActivities: recentBehavior.length,
                dominantActivity: activityType
            }
        });
    } catch (err) {
        console.error('Track behavior error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/ai/detect-distraction
 * Real-time distraction detection
 */
router.post('/detect-distraction', async (req, res) => {
    try {
        const { currentActivity, context } = req.body;

        if (!currentActivity) {
            return res.status(400).json({ error: 'currentActivity is required' });
        }

        // Get user's recent behavior for context
        const recentBehavior = await BehaviorSession.find({
            userId: req.user.id
        })
            .sort({ startTime: -1 })
            .limit(10);

        // Simple rule-based detection
        const avgDistractionScore = recentBehavior.length > 0
            ? recentBehavior.reduce((sum, b) => sum + b.distractionScore, 0) / recentBehavior.length
            : 0;

        const isDistracted = avgDistractionScore > 50;
        const confidence = Math.min(recentBehavior.length / 10, 1);

        const triggers = [];
        if (avgDistractionScore > 70) triggers.push('high-distraction-score');
        if (recentBehavior.filter(b => b.appSwitches > 3).length > 2) triggers.push('frequent-app-switching');
        if (['TikTok', 'Instagram', 'YouTube'].includes(currentActivity)) triggers.push('distraction-app');

        const recommendation = isDistracted
            ? 'Consider taking a break or switching to a focus task'
            : 'Good focus! Keep it up';

        res.json({
            isDistracted,
            confidence,
            distractionScore: Math.round(avgDistractionScore),
            triggers,
            recommendation,
            timestamp: new Date()
        });
    } catch (err) {
        console.error('Detect distraction error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/ai/predict-focus
 * Predict optimal focus windows
 */
router.get('/predict-focus', async (req, res) => {
    try {
        const now = new Date();
        const timeOfDay = parseInt(req.query.timeOfDay) || now.getHours();
        const dayOfWeek = parseInt(req.query.dayOfWeek) || now.getDay();

        // Get user's historical focus sessions
        const focusSessions = await FocusSession.find({
            userId: req.user.id,
            completed: true
        })
            .sort({ startedAt: -1 })
            .limit(50);

        // Analyze by hour
        const hourlyPerformance = {};
        focusSessions.forEach(session => {
            const hour = new Date(session.startedAt).getHours();
            if (!hourlyPerformance[hour]) {
                hourlyPerformance[hour] = { total: 0, count: 0 };
            }
            hourlyPerformance[hour].total += session.actualMinutes || 0;
            hourlyPerformance[hour].count += 1;
        });

        // Find peak hour
        let peakFocusHour = 9; // Default
        let maxAvg = 0;
        Object.entries(hourlyPerformance).forEach(([hour, data]) => {
            const avg = data.total / data.count;
            if (avg > maxAvg) {
                maxAvg = avg;
                peakFocusHour = parseInt(hour);
            }
        });

        // Generate optimal times
        const optimalTimes = Object.entries(hourlyPerformance)
            .map(([hour, data]) => ({
                hour: parseInt(hour),
                score: (data.total / data.count) / 60 // Normalize to 0-1
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);

        const currentScore = hourlyPerformance[timeOfDay]
            ? (hourlyPerformance[timeOfDay].total / hourlyPerformance[timeOfDay].count) / 60
            : 0.5;

        const recommendation = currentScore > 0.7
            ? 'Excellent time for focused work!'
            : currentScore > 0.5
                ? 'Good time for moderate tasks'
                : 'Consider scheduling deep work for your peak hours';

        res.json({
            focusScore: currentScore,
            confidence: Math.min(focusSessions.length / 20, 1),
            recommendation,
            optimalTimes,
            peakFocusHour,
            timestamp: new Date()
        });
    } catch (err) {
        console.error('Predict focus error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/ai/focus-dna
 * Generate personalized Focus DNA
 */
router.get('/focus-dna', async (req, res) => {
    try {
        // Get user's behavior and focus data
        const [behaviorSessions, focusSessions, user] = await Promise.all([
            BehaviorSession.find({ userId: req.user.id })
                .sort({ startTime: -1 })
                .limit(100),
            FocusSession.find({ userId: req.user.id })
                .sort({ startedAt: -1 })
                .limit(100),
            User.findById(req.user.id)
        ]);

        // Use existing focus intelligence engine
        const focusDNA = buildFocusDNA(behaviorSessions, focusSessions);

        // Add additional insights
        const strengths = [];
        const improvements = [];

        if (focusDNA.focusScore > 70) {
            strengths.push('Excellent focus consistency');
        }
        if (focusDNA.totalFocusMinutes > 300) {
            strengths.push('High total focus time');
        }
        if (user.streak > 5) {
            strengths.push(`${user.streak}-day focus streak`);
        }

        if (focusDNA.avgDistractionScore > 60) {
            improvements.push('Reduce distraction app usage');
        }
        if (focusDNA.totalFocusMinutes < 120) {
            improvements.push('Increase daily focus time');
        }

        res.json({
            focusScore: focusDNA.focusScore,
            totalFocusMinutes: focusDNA.totalFocusMinutes,
            avgDistractionScore: focusDNA.avgDistractionScore,
            topDistraction: focusDNA.topPlatform,
            peakFocusHour: focusDNA.peakFocusHour,
            focusPattern: focusDNA.peakFocusHour < 12 ? 'morning-person' : 'afternoon-person',
            strengths,
            improvements,
            insight: focusDNA.insight,
            weeklyTrend: focusDNA.weekBars,
            timestamp: new Date()
        });
    } catch (err) {
        console.error('Focus DNA error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/ai/select-mission
 * AI-powered mission selection
 */
router.post('/select-mission', async (req, res) => {
    try {
        const { availableMissions, currentContext } = req.body;

        if (!availableMissions || !Array.isArray(availableMissions)) {
            return res.status(400).json({ error: 'availableMissions array is required' });
        }

        // Get user's current state
        const user = await User.findById(req.user.id);

        // Simple selection logic based on focus score and time
        const now = new Date();
        const hour = now.getHours();
        const isHighEnergy = hour >= 9 && hour <= 11 || hour >= 14 && hour <= 16;

        // Sort missions by complexity and user's focus score
        const sortedMissions = availableMissions.sort((a, b) => {
            const aScore = (a.xp || 0) * (user.focusScore / 100);
            const bScore = (b.xp || 0) * (user.focusScore / 100);
            return bScore - aScore;
        });

        const selectedMission = isHighEnergy && user.focusScore > 60
            ? sortedMissions[0]
            : sortedMissions[Math.floor(sortedMissions.length / 2)] || sortedMissions[0];

        const reasoning = isHighEnergy && user.focusScore > 60
            ? 'High energy time and good focus score - perfect for challenging tasks'
            : 'Moderate energy - starting with a manageable task';

        res.json({
            selectedMission,
            reasoning,
            confidence: 0.75,
            alternatives: sortedMissions.slice(1, 3),
            timestamp: new Date()
        });
    } catch (err) {
        console.error('Select mission error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/ai/behavior-analysis
 * Get detailed behavior analysis
 */
router.get('/behavior-analysis', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        // Get behavior data
        const behaviorSessions = await BehaviorSession.find({
            userId: req.user.id,
            startTime: { $gte: startDate }
        }).sort({ startTime: -1 });

        // Analyze patterns
        const summary = {
            totalSessions: behaviorSessions.length,
            avgDistractionScore: behaviorSessions.length > 0
                ? behaviorSessions.reduce((sum, b) => sum + b.distractionScore, 0) / behaviorSessions.length
                : 0,
            totalMinutes: behaviorSessions.reduce((sum, b) => sum + b.durationMinutes, 0)
        };

        const patterns = {
            mostDistracting: behaviorSessions
                .sort((a, b) => b.distractionScore - a.distractionScore)
                .slice(0, 3)
                .map(b => b.platform),
            peakDistractionHours: [] // Could be calculated
        };

        const trends = {
            improving: summary.avgDistractionScore < 50,
            direction: summary.avgDistractionScore < 50 ? 'positive' : 'needs attention'
        };

        const recommendations = [];
        if (summary.avgDistractionScore > 60) {
            recommendations.push('Try scheduling focus sessions during your peak hours');
        }
        if (patterns.mostDistracting.includes('TikTok') || patterns.mostDistracting.includes('Instagram')) {
            recommendations.push('Consider using app blockers for social media');
        }

        res.json({
            summary,
            patterns,
            trends,
            recommendations,
            timeRange: { start: startDate, end: new Date() }
        });
    } catch (err) {
        console.error('Behavior analysis error:', err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/ai/health
 * Check AI module health
 */
router.get('/health', async (req, res) => {
    try {
        res.json({
            status: 'healthy',
            aiModuleInstalled: aiModuleAvailable,
            modules: {
                distractionDetector: 'active',
                focusPredictor: 'active',
                focusDNAGenerator: 'active',
                missionSelector: 'active',
                behaviorAnalyzer: 'active'
            },
            mode: aiModuleAvailable ? 'AI-powered' : 'rule-based fallback',
            timestamp: new Date()
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
