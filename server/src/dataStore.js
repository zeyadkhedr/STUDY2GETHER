// Simple in-memory data store
const dataStore = {
    users: [
        {
            id: '1',
            email: 'admin@whiteboard.com',
            password: 'admin123', // In a real app, this would be hashed
            username: 'admin',
            role: 'admin'
        }
    ],
    boards: [],
    notes: []
};

// Helper functions
const findUserByEmail = (email) => {
    return dataStore.users.find(user => user.email === email);
};

const findUserById = (id) => {
    return dataStore.users.find(user => user.id === id);
};

const addUser = (user) => {
    const newUser = {
        ...user,
        id: Date.now().toString(), // Simple ID generation
        role: 'user' // Default role
    };
    dataStore.users.push(newUser);
    return newUser;
};

const addBoard = (board) => {
    const newBoard = {
        ...board,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };
    dataStore.boards.push(newBoard);
    return newBoard;
};

const addNote = (note) => {
    const newNote = {
        ...note,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };
    dataStore.notes.push(newNote);
    return newNote;
};

// In-memory storage for rooms
let rooms = [];
let roomIdCounter = 1;

const roomStore = {
    createRoom: (roomData) => {
        const room = {
            id: roomIdCounter++,
            ...roomData,
            createdAt: new Date()
        };
        rooms.push(room);
        return room;
    },

    getRoom: (roomId) => {
        return rooms.find(r => r.id === parseInt(roomId));
    },

    getPublicRooms: () => {
        return rooms.filter(room => !room.isPrivate);
    },

    updateRoom: (roomId, updates) => {
        const roomIndex = rooms.findIndex(r => r.id === parseInt(roomId));
        if (roomIndex === -1) return null;
        
        rooms[roomIndex] = { ...rooms[roomIndex], ...updates };
        return rooms[roomIndex];
    },

    deleteRoom: (roomId) => {
        rooms = rooms.filter(r => r.id !== parseInt(roomId));
    }
};

module.exports = {
    dataStore,
    findUserByEmail,
    findUserById,
    addUser,
    addBoard,
    addNote,
    roomStore
}; 