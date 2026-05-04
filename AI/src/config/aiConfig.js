// AI System Configuration
module.exports = {
    // Distraction Detection Thresholds
    distraction: {
        rapidSwitching: {
            threshold: 3, // switches
            timeWindow: 2 * 60 * 1000, // 2 minutes in ms
            score: 30
        },
        shortSession: {
            threshold: 30 * 1000, // 30 seconds in ms
            minSessions: 5,
            score: 25
        },
        excessiveScrolling: {
            threshold: 60 * 1000, // 60 seconds in ms
            score: 20
        },
        microInteractionOverload: {
            tapThreshold: 10, // taps
            tapWindow: 10 * 1000, // 10 seconds in ms
            scrollChangeThreshold: 5, // direction changes
            scrollWindow: 15 * 1000, // 15 seconds in ms
            score: 35
        },
        lateNightUsage: {
            startHour: 23, // 11 PM
            endHour: 6, // 6 AM
            score: 15
        },
        distractionApp: {
            score: 30,
            apps: ['instagram', 'tiktok', 'youtube', 'facebook', 'twitter', 'snapchat']
        },
        severityLevels: {
            high: 75,
            medium: 50,
            low: 25
        }
    },

    // Focus Prediction Parameters
    prediction: {
        minConfidence: 40, // percentage (AGGRESSIVE - always act, never just monitor)
        predictionWindow: 5 * 60 * 1000, // 5-10 minutes in ms
        historyWindow: 30 * 24 * 60 * 60 * 1000, // 30 days in ms
        learningPeriod: 14 * 24 * 60 * 60 * 1000, // 14 days in ms

        indicators: {
            increasingSwitches: { weight: 20, confidence: 70 },
            decliningDuration: { weight: 25, confidence: 75 },
            distractionTimeWindow: { weight: 15, confidence: 65 },
            preDistractionPattern: { weight: 30, confidence: 80 },
            focusFatigue: { weight: 20, confidence: 70, threshold: 45 * 60 * 1000 } // 45 min
        }
    },

    // Focus DNA Update Frequency
    dna: {
        updateFrequency: {
            realtime: 'behavior_events',
            hourly: 60 * 60 * 1000,
            daily: 24 * 60 * 60 * 1000,
            weekly: 7 * 24 * 60 * 60 * 1000
        },
        minDataPoints: 50, // minimum events before generating DNA
        learningPhase: 14 * 24 * 60 * 60 * 1000 // 2 weeks
    },

    // Mission Triggering Logic
    missions: {
        high: { duration: [5, 15], type: 'immediate' },
        medium: { duration: [15, 30], type: 'quick' },
        low: { duration: [30, 60], type: 'optional' },
        preventive: { duration: [30, 45], type: 'preventive' }
    },

    // Analysis Windows
    analysis: {
        recentBehavior: 5 * 60 * 1000, // 5 minutes
        predictionWindow: 10 * 60 * 1000, // 10 minutes
        sessionTimeout: 3 * 60 * 1000 // 3 minutes of inactivity = session end
    }
};
