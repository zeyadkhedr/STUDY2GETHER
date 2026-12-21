const express = require('express');
const router = express.Router();
const AdminToken = require('../models/AdminToken');
const User = require('../models/User');
const authenticateJWT = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const crypto = require('crypto');

// Generate a new admin token
router.post('/generate', authenticateJWT, adminAuth, async (req, res) => {
    try {
        const { userId, expiresIn } = req.body;
        
        // Validate user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Generate token
        const token = crypto.randomBytes(32).toString('hex');
        const validUntil = new Date(Date.now() + (expiresIn || 3600) * 1000); // Default 1 hour
        
        const adminToken = new AdminToken({
            userId: user._id,
            token,
            validUntil,
            adminUser: req.user.userId
        });
        
        await adminToken.save();
        
        res.status(201).json({
            token,
            validUntil,
            userId: user._id
        });
    } catch (error) {
        console.error('Error generating admin token:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all tokens (admin only)
router.get('/', authenticateJWT, adminAuth, async (req, res) => {
    try {
        const tokens = await AdminToken.find().populate('userId', 'username email');
        res.json(tokens);
    } catch (error) {
        console.error('Error fetching tokens:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Verify and use a token
router.post('/verify', async (req, res) => {
    try {
        const { token } = req.body;
        
        const adminToken = await AdminToken.findOne({ token });
        if (!adminToken) {
            return res.status(404).json({ message: 'Token not found' });
        }
        
        if (adminToken.isExpired()) {
            return res.status(400).json({ message: 'Token has expired' });
        }
        
        if (adminToken.isUsed) {
            return res.status(400).json({ message: 'Token has already been used' });
        }
        
        // Mark token as used
        adminToken.isUsed = true;
        adminToken.usedAt = new Date();
        await adminToken.save();
        
        // Find the user
        const user = await User.findById(adminToken.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Return success
        res.json({
            message: 'Token verified successfully',
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Error verifying token:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router; 