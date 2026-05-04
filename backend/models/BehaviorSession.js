const mongoose = require('mongoose');

const behaviorSessionSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
 
  // Platform breakdown (Insights screen)
  platform: {
    type: String,
    enum: ['TikTok', 'Instagram', 'YouTube', 'Twitter', 'Other'],
    required: true,
  },
 
  // Behavior signals
  durationMinutes: { type: Number, required: true },
  swipeCount:      { type: Number, default: 0 },
  appSwitches:     { type: Number, default: 0 },
  touchIntensity:  { type: Number, default: 0 },
  repeatCycles:    { type: Number, default: 0 },  // "3 repeated cycles" shown on detection card
 
  // Computed by intelligence engine
  distractionScore: { type: Number, default: 0 }, // 0-100
  loopDetected:     { type: Boolean, default: false },
  missionTriggered: { type: Boolean, default: false },
 
  startTime: { type: Date, required: true },
  endTime:   { type: Date },
}, { timestamps: true });
 
module.exports = mongoose.model('BehaviorSession', behaviorSessionSchema);
