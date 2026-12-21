const express = require('express');
const router = express.Router();
const dataStore = require('../models/data');
const rooms = dataStore.rooms;
const { authenticateJWT } = require('./auth');

// Create a new room
router.post('/', authenticateJWT, (req, res) => {
    const { name, isPublic, password } = req.body;
    const roomId = Date.now().toString();
    
    const newRoom = {
        id: roomId,
        name,
        isPublic: isPublic || false,
        password,
        createdBy: req.user.userId,
        createdAt: new Date().toISOString(),
        participants: [req.user.userId]
    };
    
    rooms.push(newRoom);
    res.status(201).json(newRoom);
});

// Get all public rooms
router.get('/', authenticateJWT, (req, res) => {
    const publicRooms = rooms.filter(room => room.isPublic);
    res.json(publicRooms);
});

// Get user's rooms
router.get('/my-rooms', authenticateJWT, (req, res) => {
    const myRooms = rooms.filter(room => 
        room.createdBy === req.user.userId || 
        room.participants.includes(req.user.userId)
    );
    res.json(myRooms);
});

// Get room details
router.get('/:roomId', authenticateJWT, (req, res) => {
    const room = rooms.find(r => r.id === req.params.roomId);
    if (!room) {
        return res.status(404).json({ message: 'Room not found' });
    }
    res.json(room);
});

// Join a room
router.post('/:roomId/join', authenticateJWT, (req, res) => {
    const { password } = req.body;
    const room = rooms.find(r => r.id === req.params.roomId);
    
    if (!room) {
        return res.status(404).json({ message: 'Room not found' });
    }
    
    if (room.password && room.password !== password) {
        return res.status(401).json({ message: 'Invalid password' });
    }
    
    if (!room.participants.includes(req.user.userId)) {
        room.participants.push(req.user.userId);
    }
    
    res.json(room);
});

// Leave a room
router.post('/:roomId/leave', authenticateJWT, (req, res) => {
    const room = rooms.find(r => r.id === req.params.roomId);
    
    if (!room) {
        return res.status(404).json({ message: 'Room not found' });
    }
    
    room.participants = room.participants.filter(p => p !== req.user.userId);
    res.json({ message: 'Left room successfully' });
});

module.exports = router; 