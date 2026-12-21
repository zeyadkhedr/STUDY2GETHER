const express = require('express');
const router = express.Router();
const { roomStore } = require('../dataStore');

// Create a new room
router.post('/', async (req, res) => {
  try {
    const { name, maxParticipants = 10, isPrivate = false, password = '', permissions = {} } = req.body;
    
    const roomData = {
      name,
      maxParticipants,
      isPrivate,
      password,
      permissions,
      createdBy: req.user?.id || 'guest',
      participants: [req.user?.id || 'guest']
    };

    const room = roomStore.createRoom(roomData);
    res.status(201).json(room);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all rooms (public only)
router.get('/', async (req, res) => {
  try {
    const publicRooms = roomStore.getPublicRooms();
    res.json(publicRooms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get room details
router.get('/:roomId', async (req, res) => {
  try {
    const room = roomStore.getRoom(req.params.roomId);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Join a room
router.post('/:roomId/join', async (req, res) => {
  try {
    const { password } = req.body;
    const room = roomStore.getRoom(req.params.roomId);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (room.isPrivate && room.password !== password) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    if (room.participants.length >= room.maxParticipants) {
      return res.status(400).json({ message: 'Room is full' });
    }

    const userId = req.user?.id || 'guest';
    if (!room.participants.includes(userId)) {
      roomStore.updateRoom(room.id, {
        participants: [...room.participants, userId]
      });
    }

    res.json(roomStore.getRoom(room.id));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Leave a room
router.post('/:roomId/leave', async (req, res) => {
  try {
    const room = roomStore.getRoom(req.params.roomId);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const userId = req.user?.id || 'guest';
    const updatedParticipants = room.participants.filter(p => p !== userId);

    if (updatedParticipants.length === 0) {
      roomStore.deleteRoom(room.id);
      return res.json({ message: 'Room deleted' });
    }

    roomStore.updateRoom(room.id, { participants: updatedParticipants });
    res.json({ message: 'Left room successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router; 