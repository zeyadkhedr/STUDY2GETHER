const mongoose = require('mongoose');

const AdminTokenSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    token: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 3600 // Token expires after 1 hour
    },
    validUntil: {
        type: Date,
        required: true
    },
    usedAt: {
        type: Date,
        default: null
    },
    isUsed: {
        type: Boolean,
        default: false
    },
    adminUser: {
        type: String,
        required: true
    }
});

// Check if token is expired
AdminTokenSchema.methods.isExpired = function() {
    return new Date() > this.validUntil;
};

module.exports = mongoose.model('AdminToken', AdminTokenSchema); 