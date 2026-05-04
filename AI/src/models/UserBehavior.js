const mongoose = require('mongoose');

const userBehaviorSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        index: true
    },
    timestamp: {
        type: Date,
        required: true,
        default: Date.now,
        index: true
    },
    eventType: {
        type: String,
        required: true,
        enum: ['app_switch', 'scroll', 'tap', 'session_start', 'session_end', 'mission_complete']
    },
    appName: {
        type: String,
        required: true
    },
    sessionDuration: {
        type: Number, // milliseconds
        default: 0
    },
    scrollSpeed: {
        type: Number, // pixels per second
        default: 0
    },
    tapFrequency: {
        type: Number, // taps per minute
        default: 0
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
});

// Index for efficient time-based queries
userBehaviorSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('UserBehavior', userBehaviorSchema);
