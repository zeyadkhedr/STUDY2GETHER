const express = require('express');
const router = express.Router();
const dataStore = require('../models/data');
const boards = dataStore.boards;
const rooms = dataStore.rooms;
const { authenticateJWT } = require('./auth');

// Create or update a board
router.post('/:roomId', authenticateJWT, (req, res) => {
    const { roomId, boardData, userId } = req.body;
    
    let board = boards.find(b => b.roomId === roomId);
    
    if (board) {
        board.data = boardData;
        board.updatedAt = new Date().toISOString();
        board.updatedBy = userId;
    } else {
        board = {
            id: Date.now().toString(),
            roomId,
            data: boardData,
            createdBy: userId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            updatedBy: userId
        };
        boards.push(board);
    }
    
    res.json(board);
});

// Get a board by room ID
router.get('/:roomId', authenticateJWT, (req, res) => {
    const roomId = req.params.roomId;
    let board = boards.find(b => b.roomId === roomId);
    
    if (!board) {
        // If board not found, create a new empty one for this room
        console.log(`Board not found for room ${roomId}, creating a new one.`);
        board = {
            id: Date.now().toString(), // Assign a new ID
            roomId: roomId,
            data: [], // Start with empty board data (paths)
            createdBy: req.user.userId, // Assign the requesting user as creator
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            updatedBy: req.user.userId
        };
        boards.push(board); // Add the new board to the store
        
        // Return the newly created board with a 200 status
        // Or potentially 201 Created if preferred, but 200 is fine for GET
        return res.status(200).json(board);
    }
    
    // If board was found, return it
    res.json(board);
});

// Get all boards for a user
router.get('/', authenticateJWT, (req, res) => {
    const userBoards = boards.filter(board => {
        const room = rooms.find(r => r.id === board.roomId);
        return room && (room.createdBy === req.user.userId || room.participants.includes(req.user.userId));
    });
    
    res.json(userBoards);
});

// Delete a board
router.delete('/:roomId', authenticateJWT, (req, res) => {
    const index = boards.findIndex(b => b.roomId === req.params.roomId);
    
    if (index === -1) {
        return res.status(404).json({ message: 'Board not found' });
    }
    
    boards.splice(index, 1);
    res.json({ message: 'Board deleted successfully' });
});

module.exports = router; 