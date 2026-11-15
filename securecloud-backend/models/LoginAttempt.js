const mongoose = require('mongoose');

const loginAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  attemptedAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 30,
  },
}, {
  versionKey: false,
});

loginAttemptSchema.index({ userId: 1, attemptedAt: -1 });

module.exports = mongoose.model('LoginAttempt', loginAttemptSchema);
