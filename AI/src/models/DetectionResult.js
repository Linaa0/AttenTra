const mongoose = require('mongoose');

const detectionResultSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        index: true
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    resultType: {
        type: String,
        enum: ['distraction', 'prediction'],
        required: true
    },
    // Distraction detection fields
    isDistracted: Boolean,
    severity: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH']
    },
    score: Number,
    triggeredRules: [String],

    // Prediction fields
    probability: Number, // 0-100
    predictionWindow: Number, // milliseconds
    indicators: [String],
    confidence: Number, // 0-100

    // Common fields
    recommendedAction: String,
    missionTriggered: {
        type: Boolean,
        default: false
    },
    missionId: String
});

detectionResultSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('DetectionResult', detectionResultSchema);
