const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name:             { type: String, required: true, unique: true, trim: true },
  members:          [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  totalXP:          { type: Number, default: 0 },
  gardenHealth:     { type: Number, default: 50 },  // 0-100, shown as AR garden
  completedMissions:{ type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Team', teamSchema);