const mongoose = require('mongoose');

// One document = one Pomodoro / Deep Flow / Custom session
const focusSessionSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Focus screen modes
  mode:      { type: String, enum: ['pomodoro', 'deepflow', 'custom'], default: 'pomodoro' },
  durationMinutes: { type: Number, required: true },   // planned duration
  actualMinutes:   { type: Number, default: 0 },       // actual time focused
  completed:       { type: Boolean, default: false },

   // XP awarded (the awards)
  xpEarned:  { type: Number, default: 0 },
 
  startedAt:  { type: Date, default: Date.now },
  endedAt:    { type: Date },
}, { timestamps: true });
 
module.exports = mongoose.model('FocusSession', focusSessionSchema);
