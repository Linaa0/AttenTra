const { average, calculateRate, calculateTrend } = require('../utils/statisticsUtils');
const { getHourOfDay } = require('../utils/timeUtils');

/**
 * Analyze behavior patterns from user events
 */
class BehaviorAnalyzer {

    /**
     * Calculate app switching rate
     */
    static calculateSwitchRate(events, timeWindowMs) {
        const switches = events.filter(e => e.eventType === 'app_switch');
        return calculateRate(switches.length, timeWindowMs, 1); // per minute
    }

    /**
     * Calculate average session duration
     */
    static calculateAvgSessionDuration(events) {
        const sessions = events.filter(e => e.eventType === 'session_end');
        if (sessions.length === 0) return 0;

        const durations = sessions.map(s => s.sessionDuration);
        return average(durations);
    }

    /**
     * Calculate scroll speed
     */
    static calculateScrollSpeed(events) {
        const scrollEvents = events.filter(e => e.eventType === 'scroll');
        if (scrollEvents.length === 0) return 0;

        const speeds = scrollEvents.map(e => e.scrollSpeed);
        return average(speeds);
    }

    /**
     * Analyze switch rate trend (increasing, decreasing, stable)
     */
    static analyzeSwitchTrend(events, intervalMs = 2 * 60 * 1000) {
        const switches = events.filter(e => e.eventType === 'app_switch');
        if (switches.length < 3) return { trend: 'stable', isIncreasing: false };

        // Split into intervals
        const intervals = [];
        const startTime = switches[0].timestamp.getTime();
        const endTime = switches[switches.length - 1].timestamp.getTime();

        for (let t = startTime; t < endTime; t += intervalMs) {
            const intervalSwitches = switches.filter(s => {
                const time = s.timestamp.getTime();
                return time >= t && time < t + intervalMs;
            });
            intervals.push(intervalSwitches.length);
        }

        const trend = calculateTrend(intervals);
        return {
            trend,
            isIncreasing: trend === 'increasing',
            intervals
        };
    }

    /**
     * Analyze session duration trend
     */
    static analyzeSessionDurationTrend(events) {
        const sessions = events.filter(e => e.eventType === 'session_end');
        if (sessions.length < 3) return { trend: 'stable', isDecreasing: false };

        const durations = sessions.map(s => s.sessionDuration);
        const trend = calculateTrend(durations);

        return {
            trend,
            isDecreasing: trend === 'decreasing',
            durations
        };
    }

    /**
     * Get current focus session duration
     */
    static getCurrentFocusDuration(events) {
        // Find last session_start without corresponding session_end
        const sortedEvents = [...events].sort((a, b) =>
            b.timestamp.getTime() - a.timestamp.getTime()
        );

        const lastStart = sortedEvents.find(e => e.eventType === 'session_start');
        if (!lastStart) return 0;

        const now = Date.now();
        return now - lastStart.timestamp.getTime();
    }

    /**
     * Identify behavior sequence patterns
     */
    static identifySequencePattern(events, sequenceLength = 3) {
        if (events.length < sequenceLength) return null;

        const sequence = events
            .slice(-sequenceLength)
            .map(e => `${e.eventType}:${e.appName}`);

        return sequence;
    }

    /**
     * Check if app is in distraction category
     */
    static isDistractionApp(appName, distractionApps) {
        const lowerAppName = appName.toLowerCase();
        return distractionApps.some(app => lowerAppName.includes(app));
    }

    /**
     * Calculate focus score (0-100)
     */
    static calculateFocusScore(events, timeWindowMs) {
        const switchRate = this.calculateSwitchRate(events, timeWindowMs);
        const avgDuration = this.calculateAvgSessionDuration(events);

        // Lower switch rate = higher score
        const switchScore = Math.max(0, 100 - (switchRate * 10));

        // Longer sessions = higher score
        const durationScore = Math.min(100, (avgDuration / 1000) * 2); // 50 seconds = 100 score

        return (switchScore + durationScore) / 2;
    }

    /**
     * Group events by hour of day
     */
    static groupByHour(events) {
        const grouped = {};

        events.forEach(event => {
            const hour = getHourOfDay(event.timestamp.getTime());
            if (!grouped[hour]) grouped[hour] = [];
            grouped[hour].push(event);
        });

        return grouped;
    }
}

module.exports = BehaviorAnalyzer;
