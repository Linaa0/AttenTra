const mongoose = require('mongoose');

const focusDNASchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    },
    temporalPatterns: {
        bestFocusHours: [Number], // array of hours (0-23)
        worstDistractionHours: [Number],
        avgFocusDurationByHour: {
            type: Map,
            of: Number
        }
    },
    behavioralFingerprint: {
        avgSessionDuration: Number, // milliseconds
        avgSwitchFrequency: Number, // switches per hour
        missionCompletionRate: Number // percentage
    },
    distractionTriggers: {
        topDistractionApps: [String],
        triggerPatterns: [{
            sequence: [String],
            frequency: Number,
            avgTimeToDistraction: Number
        }]
    },
    focusCapacity: {
        maxFocusDuration: Number, // milliseconds
        optimalBreakInterval: Number, // milliseconds
        improvementRate: Number // percentage per week
    },
    missionEffectiveness: {
        preferredMissionTypes: [String],
        avgCompletionTime: Number, // milliseconds
        focusRestorationRate: Number // percentage
    },
    dataPoints: {
        type: Number,
        default: 0
    },
    learningPhase: {
        type: Boolean,
        default: true
    }
});

module.exports = mongoose.model('FocusDNA', focusDNASchema);
