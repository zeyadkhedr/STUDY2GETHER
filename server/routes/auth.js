const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Import data store
const dataStore = require('../models/data');
const users = dataStore.users;
const JWT_SECRET = dataStore.JWT_SECRET;

// Authentication middleware
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ message: 'Authentication token required' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        console.error('JWT verification error:', error.message);
        return res.status(401).json({ message: 'Invalid token' });
    }
};

// Sign in route
router.post('/signin', (req, res) => {
    const { email, password } = req.body;
    
    console.log('Sign in attempt:', email);
    console.log('Available users:', users);

    // Find user
    const user = users.find(u => u.email === email);
    if (!user || user.password !== password) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign(
        { userId: user.id, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    console.log('Login successful for user:', user.username);

    res.json({
        token,
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role
        }
    });
});

// Sign up route
router.post('/signup', (req, res) => {
    const { email, password, username } = req.body;

    // Check if user exists
    if (users.some(u => u.email === email)) {
        return res.status(400).json({ message: 'User already exists' });
    }

    // Create new user
    const newUser = {
        id: Date.now().toString(),
        email,
        password,
        username,
        role: 'user'
    };
    users.push(newUser);

    // Generate token
    const token = jwt.sign(
        { userId: newUser.id, role: newUser.role },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    res.status(201).json({
        token,
        user: {
            id: newUser.id,
            email: newUser.email,
            username: newUser.username,
            role: newUser.role
        }
    });
});

// Guest sign in route
router.post('/guest', (req, res) => {
    const guestUsername = `guest_${Date.now()}`;
    const guestUser = {
        id: Date.now().toString(),
        email: `${guestUsername}@guest.com`,
        password: 'guest',
        username: guestUsername,
        role: 'guest'
    };
    users.push(guestUser);

    const token = jwt.sign(
        { userId: guestUser.id, role: guestUser.role },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    res.status(201).json({
        token,
        user: {
            id: guestUser.id,
            email: guestUser.email,
            username: guestUser.username,
            role: guestUser.role
        }
    });
});

// Export router and middleware
module.exports = router;
module.exports.authenticateJWT = authenticateJWT; 