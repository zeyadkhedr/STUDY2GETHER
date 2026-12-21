const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { findUserByEmail, addUser, findUserById } = require('../dataStore');

// Sign in route
router.post('/signin', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user by email
        const user = findUserByEmail(email);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check password (in a real app, this would compare hashed passwords)
        if (user.password !== password) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Return user data and token
        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Sign in error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Sign up route
router.post('/signup', async (req, res) => {
    try {
        const { email, password, username } = req.body;

        // Validate input
        if (!email || !password || !username) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Check if user already exists
        if (findUserByEmail(email)) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create new user
        const newUser = addUser({
            email,
            password, // In a real app, this would be hashed
            username
        });

        // Generate JWT token
        const token = jwt.sign(
            { userId: newUser.id, role: newUser.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Return user data and token
        res.status(201).json({
            token,
            user: {
                id: newUser.id,
                email: newUser.email,
                username: newUser.username,
                role: newUser.role
            }
        });
    } catch (error) {
        console.error('Sign up error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Guest sign in route
router.post('/guest', async (req, res) => {
    try {
        // Generate a unique guest username
        const guestUsername = `guest_${Date.now()}`;
        
        // Create guest user
        const guestUser = addUser({
            email: `${guestUsername}@guest.com`,
            password: 'guest', // In a real app, this would be hashed
            username: guestUsername,
            role: 'guest'
        });

        // Generate JWT token
        const token = jwt.sign(
            { userId: guestUser.id, role: guestUser.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Return guest user data and token
        res.status(201).json({
            token,
            user: {
                id: guestUser.id,
                email: guestUser.email,
                username: guestUser.username,
                role: guestUser.role
            }
        });
    } catch (error) {
        console.error('Guest sign in error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get current user route
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = findUserById(decoded.userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Return user data
        res.json({
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role
        });
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(401).json({ message: 'Invalid token' });
    }
});

module.exports = router; 