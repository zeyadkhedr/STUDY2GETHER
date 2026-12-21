// In-memory data store for the application

// Simple in-memory database
const users = [
    {
        id: '1',
        email: 'admin@whiteboard.com',
        password: 'admin123',
        username: 'admin',
        role: 'admin'
    }
];

// Room and board storage
const rooms = [];
const boards = [];

// WebSocket clients and rooms
const clients = new Map();
const roomParticipants = new Map();

// Constants
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

module.exports = {
    users,
    rooms,
    boards,
    clients,
    roomParticipants,
    JWT_SECRET
}; 