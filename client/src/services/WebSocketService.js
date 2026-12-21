class WebSocketService {
  constructor() {
    this.socket = null;
    this.onMessageCallbacks = new Map();
    this.onConnectionCallbacks = new Map();
    this.connected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.lastRoomId = null;
    this.lastUserId = null;
  }

  connect(roomId, userId) {
    if (!roomId || !userId) {
      console.error('WebSocketService: roomId and userId are required');
      return;
    }

    // Save these for reconnection attempts
    this.lastRoomId = roomId;
    this.lastUserId = userId;

    // Close existing connection if any
    if (this.socket) {
      this.disconnect();
    }

    // Construct the WebSocket URL
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = window.location.hostname === 'localhost' ? 'localhost:3002' : window.location.host;
    
    // Make sure we're using the correct path format expected by the server
    const wsUrl = `${wsProtocol}//${wsHost}/ws/${roomId}/${userId}`;
    console.log(`Attempting WebSocket connection to: ${wsUrl}`);
    
    try {
      this.socket = new WebSocket(wsUrl);

    this.socket.onopen = () => {
        console.log('WebSocket connection established successfully');
        this.connected = true;
        this.reconnectAttempts = 0;
        
        // Send a simple ping message to test the connection
        this.send('ping', { timestamp: Date.now() });
        
        // Notify all listeners
        this.onConnectionCallbacks.forEach((callback) => {
          if (typeof callback === 'function') {
            callback(true);
          }
        });
    };

    this.socket.onmessage = (event) => {
        try {
      const message = JSON.parse(event.data);
          console.log('WebSocket message received:', message);
          
          // Handle pong messages
          if (message.type === 'pong') {
            console.log('Received pong from server, connection confirmed working');
            return;
          }
          
      const callback = this.onMessageCallbacks.get(message.type);
      if (callback) {
        callback(message.data);
      }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
    };

      this.socket.onclose = (event) => {
        console.log(`WebSocket connection closed: ${event.code} - ${event.reason || 'No reason provided'}`);
        
        let reconnectMessage = '';
        
        if (event.code === 1006) {
          reconnectMessage = 'Connection closed abnormally - server may be down or WebSocket path may be incorrect';
          console.warn(reconnectMessage);
        } else if (event.code === 1000) {
          reconnectMessage = 'Connection closed normally';
        } else if (event.code === 1008) {
          reconnectMessage = 'Connection closed due to policy violation: ' + event.reason;
        } else if (event.code === 1011) {
          reconnectMessage = 'Connection closed due to server error: ' + event.reason;
        }
        
        this.connected = false;
        
        // Notify all listeners
        this.onConnectionCallbacks.forEach((callback) => {
          if (typeof callback === 'function') {
            callback(false, reconnectMessage);
          }
        });
        
        // Attempt to reconnect if not closed intentionally
        if (event.code !== 1000) {
          this.attemptReconnect();
        }
    };

    this.socket.onerror = (error) => {
        console.error('WebSocket error occurred:', error);
        console.log('Check if server is running and WebSocket endpoint is available');
        
        // Try a simple HTTP fetch to see if the server is up
        this.checkServerAvailability();
      };
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
    }
  }
  
  checkServerAvailability() {
    // Try to access a simple endpoint to see if the server is running
    fetch('http://localhost:3002/api/ws-status')
      .then(response => {
        if (response.ok) {
          console.log('Server is running, but WebSocket connection failed. Check WebSocket configuration.');
        }
      })
      .catch(error => {
        console.error('Server does not appear to be running:', error);
      });
  }
  
  attemptReconnect() {
    if (!this.lastRoomId || !this.lastUserId) {
      console.warn('Cannot reconnect: missing room ID or user ID');
      return;
    }
    
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const timeout = 1000 * Math.pow(2, this.reconnectAttempts);
      console.log(`Attempting to reconnect in ${timeout}ms (attempt ${this.reconnectAttempts})`);
      
      setTimeout(() => {
        if (!this.connected) {
          this.connect(this.lastRoomId, this.lastUserId);
        }
      }, timeout);
    } else {
      console.error(`Failed to reconnect after ${this.maxReconnectAttempts} attempts`);
    }
  }

  disconnect() {
    if (this.socket) {
      // Only try to close if the socket is not already closed
      if (this.socket.readyState !== WebSocket.CLOSED) {
        try {
          this.socket.close(1000, 'Disconnected by user');
        } catch (error) {
          console.error('Error closing WebSocket:', error);
        }
      }
      this.socket = null;
      this.connected = false;
    }
  }

  isConnected() {
    return this.connected && this.socket && this.socket.readyState === WebSocket.OPEN;
  }

  send(type, data) {
    if (this.isConnected()) {
      try {
        const message = JSON.stringify({ type, data });
        console.log('Sending WebSocket message:', { type, data });
        this.socket.send(message);
        return true;
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
        return false;
      }
    } else {
      console.warn('Cannot send message - WebSocket not connected');
      return false;
    }
  }

  onMessage(type, callback) {
    this.onMessageCallbacks.set(type, callback);
  }

  removeMessageListener(type) {
    this.onMessageCallbacks.delete(type);
  }

  onConnectionChange(id, callback) {
    if (callback === null) {
      this.removeConnectionListener(id);
    } else {
      this.onConnectionCallbacks.set(id, callback);
  }
  }
  
  removeConnectionListener(id) {
    this.onConnectionCallbacks.delete(id);
  }

  // Board methods
  sendBoardUpdate(boardData, userId, roomId) {
    console.log('Sending board update with data structure:', boardData);
    return this.send('board-update', { boardData, userId, roomId });
  }

  // Room methods
  sendJoinRoom(roomId, userId) {
    return this.send('join-room', { roomId, userId });
  }

  sendLeaveRoom(roomId, userId) {
    return this.send('leave-room', { roomId, userId });
  }

  // Signaling methods for WebRTC
  sendOffer(offer, to) {
    return this.send('offer', { offer, to });
  }

  sendAnswer(answer, to) {
    return this.send('answer', { answer, to });
  }

  sendIceCandidate(candidate, to) {
    return this.send('ice-candidate', { candidate, to });
  }
}

// Export a singleton instance
export default new WebSocketService(); 