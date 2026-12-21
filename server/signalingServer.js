const WebSocket = require('ws');
const http = require('http');

const server = http.createServer((req, res) => {
  // Handle CORS
  res.writeHead(200, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end('WebSocket server is running');
});

const wss = new WebSocket.Server({ 
  server,
  clientTracking: true,
  perMessageDeflate: false
});

const rooms = new Map(); // Map of roomId to Map of userId to WebSocket

wss.on('connection', (ws, req) => {
  console.log('New client connected from:', req.socket.remoteAddress);
  let userId = null;
  let roomId = null;

  // Set a ping interval to keep the connection alive
  const pingInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  }, 30000);

  ws.on('pong', () => {
    console.log('Received pong from client');
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log('Received message:', data.type, 'from user:', userId);

      switch (data.type) {
        case 'register':
          userId = data.userId;
          roomId = data.roomId;
          
          console.log(`User ${userId} joining room ${roomId}`);
          
          // Initialize room if it doesn't exist
          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Map());
            console.log(`Created new room: ${roomId}`);
          }
          
          // Add user to room
          rooms.get(roomId).set(userId, ws);
          console.log(`User ${userId} added to room ${roomId}`);
          
          // Send current participant list to the new user
          const currentParticipants = Array.from(rooms.get(roomId).keys());
          ws.send(JSON.stringify({
            type: 'participant-list',
            participants: currentParticipants
          }));
          
          // Broadcast updated list to all users in the room
          broadcastParticipantList(roomId);
          break;

        case 'offer':
          const targetRoom = rooms.get(roomId);
          if (targetRoom) {
            const targetWs = targetRoom.get(data.target);
            if (targetWs) {
              console.log(`Sending offer from ${userId} to ${data.target}`);
              targetWs.send(JSON.stringify({
                type: 'offer',
                from: userId,
                offer: data.offer
              }));
            } else {
              console.log(`Target user ${data.target} not found in room ${roomId}`);
            }
          } else {
            console.log(`Room ${roomId} not found`);
          }
          break;

        case 'answer':
          const answerRoom = rooms.get(roomId);
          if (answerRoom) {
            const answerTargetWs = answerRoom.get(data.target);
            if (answerTargetWs) {
              console.log(`Sending answer from ${userId} to ${data.target}`);
              answerTargetWs.send(JSON.stringify({
                type: 'answer',
                from: userId,
                answer: data.answer
              }));
            }
          }
          break;

        case 'ice-candidate':
          const candidateRoom = rooms.get(roomId);
          if (candidateRoom) {
            const candidateTargetWs = candidateRoom.get(data.target);
            if (candidateTargetWs) {
              console.log(`Sending ICE candidate from ${userId} to ${data.target}`);
              candidateTargetWs.send(JSON.stringify({
                type: 'ice-candidate',
                from: userId,
                candidate: data.candidate
              }));
            }
          }
          break;
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  });

  ws.on('close', () => {
    console.log(`Client disconnected: ${userId}`);
    clearInterval(pingInterval);
    
    if (userId && roomId && rooms.has(roomId)) {
      rooms.get(roomId).delete(userId);
      console.log(`User ${userId} removed from room ${roomId}`);
      
      if (rooms.get(roomId).size === 0) {
        rooms.delete(roomId);
        console.log(`Room ${roomId} deleted (no more participants)`);
      } else {
        broadcastParticipantList(roomId);
      }
    }
  });
});

function broadcastParticipantList(roomId) {
  const room = rooms.get(roomId);
  if (!room) {
    console.log(`Room ${roomId} not found for broadcast`);
    return;
  }

  const participantList = Array.from(room.keys());
  console.log(`Broadcasting participant list for room ${roomId}:`, participantList);
  
  const message = JSON.stringify({
    type: 'participant-list',
    participants: participantList
  });

  room.forEach((client, userId) => {
    if (client.readyState === WebSocket.OPEN) {
      console.log(`Sending participant list to user ${userId}`);
      client.send(message);
    } else {
      console.log(`Client ${userId} is not in OPEN state`);
    }
  });
}

const PORT = process.env.SIGNALING_PORT || 5001;
server.listen(PORT, () => {
  console.log(`Signaling server is running on port ${PORT}`);
  console.log(`WebSocket server is ready for connections`);
}); 