const mongoose = require('mongoose');

const missionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
  },
  icon: {
    type: String,
    default: 'zap',
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: ['daily', 'weekly', 'behavior_reset', 'team'],
    default: 'daily',
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'once'],
    default: 'daily',
  },
  xpReward: {
    type: Number,
    default: 100,
  },
  progressCurrent: {
    type: Number,
    default: 0,
  },
  progressTarget: {
    type: Number,
    required: true,
  },
  progressUnit: {
    type: String,
    default: 'points',
  },
  triggerType: {
    type: String,
    enum: ['focus_timer', 'app_switch', 'deep_session', 'morning_checkin', 'streak', 'behavior_reset', 'team'],
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'expired', 'failed'],
    default: 'active',
    index: true,
  },
  expiresAt: {
    type: Date,
  },
  completedAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Index for efficient queries
missionSchema.index({ userId: 1, status: 1, category: 1 });
missionSchema.index({ userId: 1, expiresAt: 1 });

module.exports = mongoose.model('Mission', missionSchema);
