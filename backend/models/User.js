const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username:       { type: String, required: true, unique: true, trim: true, minlength: 3 },
  email:          { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:       { type: String, required: true, minlength: 6, select: false },
  googleId:       { type: String, sparse: true, unique: true },
  firstName:      { type: String, default: '' },
  avatarInitials: { type: String, default: '' },

  // Gamification
  credits:        { type: Number, default: 0 },   // called "Focus Credits" in pitch deck
  streak:         { type: Number, default: 0 },
  lastActiveDate: { type: Date },

  // Focus score 0-100
  focusScore:     { type: Number, default: 0 },

  // Focus Garden — pitch deck: seed after 3 sessions, plant after 7, tree after 30
  completedSessionCount: { type: Number, default: 0 },
  gardenStage: {
    type: String,
    enum: ['none', 'seed', 'plant', 'tree'],
    default: 'none',
  },

  // Cumulative stats
  totalFocusMinutes: { type: Number, default: 0 },
  totalSessions:     { type: Number, default: 0 },

  // Password reset fields
  resetCode:       { type: String, select: false },
  resetCodeExpiry: { type: Date,   select: false },

  // Team reference
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (!this.avatarInitials && this.username) {
    this.avatarInitials = this.username.slice(0, 2).toUpperCase();
  }
  next();
});

userSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Derive garden stage from completed session count (pitch deck spec)
userSchema.methods.computeGardenStage = function() {
  if (this.completedSessionCount >= 30) return 'tree';
  if (this.completedSessionCount >= 7)  return 'plant';
  if (this.completedSessionCount >= 3)  return 'seed';
  return 'none';
};

module.exports = mongoose.model('User', userSchema);