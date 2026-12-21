// Test script for WebSocket functionality
const WebSocket = require('ws');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Default values
const DEFAULT_SERVER = 'ws://localhost:3002/ws';
const DEFAULT_ROOM = 'test-room';
const DEFAULT_USER = 'test-user';

// Ask for server, room, and user
rl.question(`WebSocket server URL (default: ${DEFAULT_SERVER}): `, (server) => {
  const wsServer = server || DEFAULT_SERVER;
  
  rl.question(`Room ID (default: ${DEFAULT_ROOM}): `, (roomId) => {
    const room = roomId || DEFAULT_ROOM;
    
    rl.question(`User ID (default: ${DEFAULT_USER}): `, (userId) => {
      const user = userId || DEFAULT_USER;
      
      // Connect to WebSocket server
      const wsUrl = `${wsServer}/${room}/${user}`;
      console.log(`Connecting to ${wsUrl}...`);
      
      const ws = new WebSocket(wsUrl);
      
      ws.on('open', () => {
        console.log('Connected to WebSocket server');
        
        // Send join room message
        const joinMessage = {
          type: 'join-room',
          data: { roomId: room, userId: user }
        };
        ws.send(JSON.stringify(joinMessage));
        console.log('Sent join room message:', joinMessage);
        
        // Setup stdin to send messages
        console.log('\nType messages to send (format: type:message):');
        console.log('Examples:');
        console.log('  board-update:{"data":"test data"}');
        console.log('  leave-room:{}');
        console.log('  (Ctrl+C to exit)\n');
        
        rl.on('line', (input) => {
          if (input === 'exit') {
            ws.close();
            rl.close();
            return;
          }
          
          try {
            const [type, dataStr] = input.split(':', 2);
            let data;
            
            try {
              data = JSON.parse(dataStr || '{}');
            } catch (e) {
              data = { message: dataStr };
            }
            
            const message = { type, data };
            ws.send(JSON.stringify(message));
            console.log('Sent message:', message);
          } catch (error) {
            console.error('Error sending message:', error.message);
          }
        });
      });
      
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data);
          console.log('Received message:', message);
        } catch (error) {
          console.log('Received raw message:', data);
        }
      });
      
      ws.on('close', (code, reason) => {
        console.log(`WebSocket connection closed: ${code} ${reason}`);
        rl.close();
      });
      
      ws.on('error', (error) => {
        console.error('WebSocket error:', error.message);
        rl.close();
      });
    });
  });
});

// Handle exit
rl.on('close', () => {
  console.log('Exiting test script');
  process.exit(0);
}); 