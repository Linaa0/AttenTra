const config = require('../config/aiConfig');
const BehaviorAnalyzer = require('./behaviorAnalyzer');
const { average, mostFrequent, percentage } = require('../utils/statisticsUtils');
const { getHourOfDay } = require('../utils/timeUtils');

/**
 * Focus DNA Generation System
 * Builds personalized user profile over time
 */
class FocusDNAGenerator {

    /**
     * Generate or update Focus DNA profile
     * @param {String} userId - User ID
     * @param {Array} allBehaviorData - All historical behavior events
     * @param {Object} existingDNA - Existing DNA profile (if any)
     * @returns {Object} Updated Focus DNA profile
     */
    static generate(userId, allBehaviorData, existingDNA = null) {
        // Check if enough data points
        if (allBehaviorData.length < config.dna.minDataPoints) {
            return this.createLearningPhaseDNA(userId, allBehaviorData.length);
        }

        const dna = {
            userId,
            lastUpdated: Date.now(),
            temporalPatterns: this.analyzeTemporalPatterns(allBehaviorData),
            behavioralFingerprint: this.analyzeBehavioralFingerprint(allBehaviorData),
            distractionTriggers: this.analyzeDistractionTriggers(allBehaviorData),
            focusCapacity: this.analyzeFocusCapacity(allBehaviorData, existingDNA),
            missionEffectiveness: this.analyzeMissionEffectiveness(allBehaviorData),
            dataPoints: allBehaviorData.length,
            learningPhase: allBehaviorData.length < config.dna.minDataPoints * 2
        };

        return dna;
    }

    /**
     * Analyze temporal patterns (when user focuses best/worst)
     */
    static analyzeTemporalPatterns(events) {
        const byHour = BehaviorAnalyzer.groupByHour(events);
        const hourlyFocusScores = {};

        // Calculate focus score for each hour
        Object.keys(byHour).forEach(hour => {
            const hourEvents = byHour[hour];
            const focusScore = BehaviorAnalyzer.calculateFocusScore(
                hourEvents,
                60 * 60 * 1000 // 1 hour window
            );
            hourlyFocusScores[hour] = focusScore;
        });

        // Find best and worst hours
        const sortedHours = Object.entries(hourlyFocusScores)
            .sort((a, b) => b[1] - a[1]);

        const bestFocusHours = sortedHours
            .slice(0, 3)
            .map(([hour]) => parseInt(hour));

        const worstDistractionHours = sortedHours
            .slice(-3)
            .map(([hour]) => parseInt(hour));

        // Calculate average focus duration by hour
        const avgFocusDurationByHour = {};
        Object.keys(byHour).forEach(hour => {
            const sessions = byHour[hour].filter(e => e.eventType === 'session_end');
            avgFocusDurationByHour[hour] = sessions.length > 0
                ? average(sessions.map(s => s.sessionDuration))
                : 0;
        });

        return {
            bestFocusHours,
            worstDistractionHours,
            avgFocusDurationByHour
        };
    }

    /**
     * Analyze behavioral fingerprint (user's typical patterns)
     */
    static analyzeBehavioralFingerprint(events) {
        const sessions = events.filter(e => e.eventType === 'session_end');
        const switches = events.filter(e => e.eventType === 'app_switch');
        const missions = events.filter(e => e.eventType === 'mission_complete');

        // Calculate averages
        const avgSessionDuration = sessions.length > 0
            ? average(sessions.map(s => s.sessionDuration))
            : 0;

        // Calculate switch frequency (per hour)
        const totalTimeMs = events.length > 0
            ? events[events.length - 1].timestamp.getTime() - events[0].timestamp.getTime()
            : 1;
        const hours = Math.max(1, totalTimeMs / (60 * 60 * 1000)); // At least 1 hour
        const avgSwitchFrequency = switches.length / hours;

        // Mission completion rate
        const totalMissions = missions.length;
        const completedMissions = missions.filter(m =>
            m.metadata && m.metadata.completed === true
        ).length;
        const missionCompletionRate = percentage(completedMissions, totalMissions);

        return {
            avgSessionDuration,
            avgSwitchFrequency,
            missionCompletionRate
        };
    }

    /**
     * Analyze distraction triggers
     */
    static analyzeDistractionTriggers(events) {
        // Find apps that lead to distraction (short sessions, rapid switching)
        const appUsage = {};

        events.forEach(event => {
            if (!appUsage[event.appName]) {
                appUsage[event.appName] = {
                    sessions: [],
                    switches: 0
                };
            }

            if (event.eventType === 'session_end') {
                appUsage[event.appName].sessions.push(event.sessionDuration);
            } else if (event.eventType === 'app_switch') {
                appUsage[event.appName].switches++;
            }
        });

        // Calculate distraction score for each app
        const appScores = Object.entries(appUsage).map(([app, data]) => {
            const avgDuration = data.sessions.length > 0
                ? average(data.sessions)
                : 0;

            // Lower duration + more switches = higher distraction score
            const distractionScore = data.switches * 10 - (avgDuration / 1000);

            return { app, score: distractionScore };
        });

        const topDistractionApps = appScores
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map(item => item.app);

        // Identify trigger patterns (sequences that lead to distraction)
        const triggerPatterns = this.identifyTriggerPatterns(events);

        return {
            topDistractionApps,
            triggerPatterns
        };
    }

    /**
     * Identify behavior sequences that lead to distraction
     */
    static identifyTriggerPatterns(events) {
        const patterns = [];
        const sequenceLength = 3;

        for (let i = 0; i < events.length - sequenceLength; i++) {
            const sequence = events.slice(i, i + sequenceLength);
            const nextEvent = events[i + sequenceLength];

            // Check if next event indicates distraction
            if (nextEvent && (
                nextEvent.eventType === 'app_switch' ||
                (nextEvent.eventType === 'session_end' && nextEvent.sessionDuration < 30000)
            )) {
                const pattern = sequence.map(e => `${e.eventType}:${e.appName}`);
                patterns.push({
                    sequence: pattern,
                    frequency: 1,
                    avgTimeToDistraction: 0 // Can be calculated with more data
                });
            }
        }

        // Aggregate similar patterns
        const aggregated = this.aggregatePatterns(patterns);
        return aggregated.slice(0, 5); // Top 5 patterns
    }

    /**
     * Aggregate similar patterns
     */
    static aggregatePatterns(patterns) {
        const patternMap = {};

        patterns.forEach(pattern => {
            const key = pattern.sequence.join('->');
            if (!patternMap[key]) {
                patternMap[key] = { ...pattern };
            } else {
                patternMap[key].frequency++;
            }
        });

        return Object.values(patternMap)
            .sort((a, b) => b.frequency - a.frequency);
    }

    /**
     * Analyze focus capacity
     */
    static analyzeFocusCapacity(events, existingDNA) {
        const sessions = events.filter(e => e.eventType === 'session_end');

        // Maximum focus duration
        const maxFocusDuration = sessions.length > 0
            ? Math.max(...sessions.map(s => s.sessionDuration))
            : 0;

        // Optimal break interval (time between productive sessions)
        const optimalBreakInterval = this.calculateOptimalBreakInterval(events);

        // Improvement rate (compare to previous DNA)
        const improvementRate = existingDNA
            ? this.calculateImprovementRate(events, existingDNA)
            : 0;

        return {
            maxFocusDuration,
            optimalBreakInterval,
            improvementRate
        };
    }

    /**
     * Calculate optimal break interval
     */
    static calculateOptimalBreakInterval(events) {
        // Find gaps between focus sessions
        const sessions = events.filter(e => e.eventType === 'session_end');
        const breaks = [];

        for (let i = 1; i < sessions.length; i++) {
            const breakDuration = sessions[i].timestamp.getTime() -
                sessions[i - 1].timestamp.getTime();

            // Only count reasonable breaks (between 1 min and 2 hours)
            if (breakDuration > 60000 && breakDuration < 7200000) {
                breaks.push(breakDuration);
            }
        }

        return breaks.length > 0 ? average(breaks) : 5 * 60 * 1000; // Default 5 min
    }

    /**
     * Calculate improvement rate
     */
    static calculateImprovementRate(events, existingDNA) {
        const recentSessions = events
            .filter(e => e.eventType === 'session_end')
            .slice(-20); // Last 20 sessions

        if (recentSessions.length === 0) return 0;

        const recentAvg = average(recentSessions.map(s => s.sessionDuration));
        const previousAvg = existingDNA.behavioralFingerprint.avgSessionDuration;

        if (previousAvg === 0) return 0;

        return ((recentAvg - previousAvg) / previousAvg) * 100;
    }

    /**
     * Analyze mission effectiveness
     */
    static analyzeMissionEffectiveness(events) {
        const missions = events.filter(e => e.eventType === 'mission_complete');

        if (missions.length === 0) {
            return {
                preferredMissionTypes: [],
                avgCompletionTime: 0,
                focusRestorationRate: 0
            };
        }

        // Group by mission type
        const byType = {};
        missions.forEach(mission => {
            const type = mission.metadata?.missionType || 'unknown';
            if (!byType[type]) byType[type] = [];
            byType[type].push(mission);
        });

        // Find most effective mission types
        const preferredMissionTypes = Object.keys(byType)
            .sort((a, b) => byType[b].length - byType[a].length)
            .slice(0, 3);

        // Average completion time
        const completionTimes = missions
            .filter(m => m.metadata?.completionTime)
            .map(m => m.metadata.completionTime);
        const avgCompletionTime = completionTimes.length > 0
            ? average(completionTimes)
            : 0;

        // Focus restoration rate (missions that led to improved focus)
        const restoredFocus = missions.filter(m =>
            m.metadata?.focusRestored === true
        ).length;
        const focusRestorationRate = percentage(restoredFocus, missions.length);

        return {
            preferredMissionTypes,
            avgCompletionTime,
            focusRestorationRate
        };
    }

    /**
     * Create DNA profile for users in learning phase
     */
    static createLearningPhaseDNA(userId, dataPoints) {
        return {
            userId,
            lastUpdated: Date.now(),
            temporalPatterns: {
                bestFocusHours: [],
                worstDistractionHours: [],
                avgFocusDurationByHour: {}
            },
            behavioralFingerprint: {
                avgSessionDuration: 0,
                avgSwitchFrequency: 0,
                missionCompletionRate: 0
            },
            distractionTriggers: {
                topDistractionApps: [],
                triggerPatterns: []
            },
            focusCapacity: {
                maxFocusDuration: 0,
                optimalBreakInterval: 5 * 60 * 1000,
                improvementRate: 0
            },
            missionEffectiveness: {
                preferredMissionTypes: [],
                avgCompletionTime: 0,
                focusRestorationRate: 0
            },
            dataPoints,
            learningPhase: true
        };
    }
}

module.exports = FocusDNAGenerator;
