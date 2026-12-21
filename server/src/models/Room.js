const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  maxParticipants: {
    type: Number,
    default: 10,
    min: 2
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    trim: true
  },
  permissions: {
    drawing: {
      type: Boolean,
      default: true
    },
    voice: {
      type: Boolean,
      default: true
    },
    screenShare: {
      type: Boolean,
      default: true
    }
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Room', roomSchema); 