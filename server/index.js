// Node 25+ removed SlowBuffer. jsonwebtoken (via jwa) still reads it at load time.
const nodeBuffer = require('buffer');
if (typeof nodeBuffer.SlowBuffer === 'undefined') {
    nodeBuffer.SlowBuffer = nodeBuffer.Buffer;
}

// Load environment variables
const path = require('path');
const fs = require('fs');

// Enhanced dotenv loading
const dotenv = require('dotenv');
const envPath = path.resolve(__dirname, '.env');

// Check if .env file exists
if (fs.existsSync(envPath)) {
    console.log(`Loading environment variables from ${envPath}`);
    const result = dotenv.config({ path: envPath });
    
    if (result.error) {
        console.error('Error loading .env file:', result.error);
    } else {
        console.log('Environment variables loaded successfully');
    }
} else {
    console.error(`.env file not found at ${envPath}`);
}

// Debug environment variables
console.log('=== ENVIRONMENT VARIABLES ===');
console.log('HUGGINGFACE_API_KEY:', process.env.HUGGINGFACE_API_KEY ? 'Exists (first 4 chars: ' + process.env.HUGGINGFACE_API_KEY.substring(0, 4) + '...)' : 'Not found');
console.log('============================');

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const http = require('http');
const WebSocket = require('ws');

// Import data store first to avoid circular dependencies
const dataStore = require('./models/data');

const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = dataStore.JWT_SECRET || 'your-secret-key'; // Use JWT_SECRET from dataStore
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// WebSocket server
const wss = new WebSocket.Server({ 
    server
});

// Define WebSocket states
const WebSocketState = {
    CONNECTING: 0,
    OPEN: 1,
    CLOSING: 2,
    CLOSED: 3
};

// Import routes
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const boardRoutes = require('./routes/boards');
const adminUserRoutes = require('./routes/adminUsers');
const adminTokenRoutes = require('./routes/adminToken');
const pdfRoutes = require('./routes/pdf');

// Export app and server for routes
// Avoid exporting users, rooms, and boards directly to prevent circular dependencies
module.exports = {
    app,
    server,
    JWT_SECRET
};

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/tokens', adminTokenRoutes);
app.use('/api/pdf', pdfRoutes);

// Add a test endpoint to check WebSocket status
app.get('/api/ws-status', (req, res) => {
    res.json({
        status: 'active',
        wsServerRunning: !!wss,
        clientCount: dataStore.clients.size,
        roomCount: dataStore.roomParticipants.size
    });
});

// WebSocket handling
wss.on('connection', (ws, req) => {
    console.log('WebSocket connection received - URL:', req.url);
    
    // Extract URL parameters
    let userId, roomId;
    try {
        const urlParts = req.url.split('/');
        // The URL format should be /ws/roomId/userId
        // or /ws/roomId/userId/ (with trailing slash)
        
        // Filter out empty strings that might appear when splitting
        const filteredParts = urlParts.filter(part => part.length > 0);
        
        if (filteredParts.length >= 3) {
            // Format is [ws, roomId, userId]
            roomId = filteredParts[1];
            userId = filteredParts[2];
        } else {
            console.error('Invalid WebSocket URL format:', req.url);
            console.error('Expected format: /ws/roomId/userId');
            ws.close(1008, 'Invalid URL format');
            return;
        }
    } catch (error) {
        console.error('Error parsing WebSocket URL:', error);
        ws.close(1011, 'Internal server error');
        return;
    }
    
    console.log(`User ${userId} connected to WebSocket for room ${roomId}`);
    dataStore.clients.set(userId, ws);
    
    // Automatically join the room
    if (roomId) {
        handleJoinRoom({ roomId }, userId, ws);
    }
    
    ws.on('message', (message) => {
        try {
            const parsedMessage = JSON.parse(message);
            console.log('WebSocket message received:', parsedMessage.type);
            
            // Handle different message types
            switch (parsedMessage.type) {
                case 'ping':
                    // Respond to ping with pong to confirm connection
                    ws.send(JSON.stringify({
                        type: 'pong',
                        data: { timestamp: Date.now() }
                    }));
                    break;
                case 'join-room':
                    handleJoinRoom(parsedMessage.data, userId, ws);
                    break;
                case 'leave-room':
                    handleLeaveRoom(parsedMessage.data, userId);
                    break;
                case 'board-update':
                    handleBoardUpdate(parsedMessage.data, roomId);
                    break;
                case 'offer':
                case 'answer':
                case 'ice-candidate':
                    handleSignalingMessage(parsedMessage, userId);
                    break;
                default:
                    console.warn('Unknown message type:', parsedMessage.type);
            }
        } catch (error) {
            console.error('Error handling message:', error);
        }
    });
    
    ws.on('close', () => {
        // Clean up when client disconnects
        console.log(`User ${userId} disconnected from WebSocket`);
        dataStore.clients.delete(userId);
        
        // Remove user from all rooms they were in
        dataStore.roomParticipants.forEach((participants, rid) => {
            if (participants.includes(userId)) {
                handleLeaveRoom({ roomId: rid }, userId);
            }
        });
    });
});

function handleJoinRoom({ roomId }, userId, ws) {
    if (!dataStore.roomParticipants.has(roomId)) {
        dataStore.roomParticipants.set(roomId, []);
    }
    
    const participants = dataStore.roomParticipants.get(roomId);
    
    if (!participants.includes(userId)) {
        participants.push(userId);
        
        // Notify existing participants about the new user
        participants.forEach(participantId => {
            if (participantId !== userId) {
                const participantWs = dataStore.clients.get(participantId);
                if (participantWs) {
                    participantWs.send(JSON.stringify({
                        type: 'participant-joined',
                        data: { userId }
                    }));
                }
            }
        });
    }
}

function handleLeaveRoom({ roomId }, userId) {
    if (dataStore.roomParticipants.has(roomId)) {
        const participants = dataStore.roomParticipants.get(roomId);
        const newParticipants = participants.filter(id => id !== userId);
        
        if (newParticipants.length === 0) {
            dataStore.roomParticipants.delete(roomId);
        } else {
            dataStore.roomParticipants.set(roomId, newParticipants);
            
            // Notify remaining participants about the user leaving
            newParticipants.forEach(participantId => {
                const participantWs = dataStore.clients.get(participantId);
                if (participantWs) {
                    participantWs.send(JSON.stringify({
                        type: 'participant-left',
                        data: { userId }
                    }));
                }
            });
        }
    }
}

function handleSignalingMessage(message, senderId) {
    const { to, ...messageData } = message.data;
    
    // Forward the message to the target user
    const targetWs = dataStore.clients.get(to);
    if (targetWs) {
        targetWs.send(JSON.stringify({
            type: message.type,
            data: {
                ...messageData,
                from: senderId
            }
        }));
    }
}

function handleBoardUpdate(data, roomId) {
    const { boardData, userId } = data;
    
    // Update the board in the database
    let board = dataStore.boards.find(b => b.roomId === roomId);
    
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
        dataStore.boards.push(board);
    }
    
    // Broadcast the update to all participants in the room
    if (dataStore.roomParticipants.has(roomId)) {
        const participants = dataStore.roomParticipants.get(roomId);
        participants.forEach(participantId => {
            // Only send to OTHER participants
            if (participantId !== userId) { 
                const participantWs = dataStore.clients.get(participantId);
                // Check if the WebSocket connection exists and is open
                if (participantWs && participantWs.readyState === WebSocketState.OPEN) { 
                    console.log(`Server: Broadcasting board update from ${userId} to ${participantId} in room ${roomId}`);
                    participantWs.send(JSON.stringify({
                        type: 'board-update',
                        data: {
                            boardData,
                            userId // Keep sending the original sender's ID
                        }
                    }));
                }
            }
        });
    }
}

// Serve static files from the React app in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/build')));
    
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
    });
}

// Start server
if (require.main === module) {
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log('Default admin user:');
        console.log('Email: admin@whiteboard.com');
        console.log('Password: admin123');
    });
} 