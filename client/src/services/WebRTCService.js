import WebSocketService from './WebSocketService';

class WebRTCService {
  constructor() {
    this.localStream = null;
    this.screenStream = null;
    this.peerConnections = {}; // Map userId -> RTCPeerConnection
    this.onTrackCallbacks = new Map(); // Map callbackId -> callback(userId, stream)
    this.onParticipantLeftCallbacks = new Map(); // Map callbackId -> callback(userId)
    this.roomId = null;
    this.userId = null; // Store local user ID
    this.isInitialized = false;
    this.configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };
  }

  setRoomId(roomId) {
    this.roomId = roomId;
  }

  setUserId(userId) {
    this.userId = userId;
  }

  async initialize() {
    if (this.isInitialized) return this.localStream;
    if (!this.userId) {
      console.error('WebRTCService: User ID must be set before initialization.');
      throw new Error('User ID not set');
    }
    try {
      console.log('WebRTC: Initializing and getting user media...');
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false // Keep video false for voice-only
      });
      console.log('WebRTC: Got local stream');
      this.isInitialized = true;
      this.setupSignalingListeners();
      return this.localStream;
    } catch (error) {
      console.error('WebRTC: Error accessing media devices:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  // Sets up listeners for signaling messages from WebSocketService
  setupSignalingListeners() {
    WebSocketService.onMessage('offer', async (data) => {
      if (data.from !== this.userId) {
        console.log(`WebRTC: Received offer from ${data.from}`);
        await this.handleOffer(data.offer, data.from);
      }
    });

    WebSocketService.onMessage('answer', async (data) => {
      if (data.from !== this.userId) {
        console.log(`WebRTC: Received answer from ${data.from}`);
        await this.handleAnswer(data.answer, data.from);
      }
    });

    WebSocketService.onMessage('ice-candidate', async (data) => {
      if (data.from !== this.userId && data.candidate) {
        // console.log(`WebRTC: Received ICE candidate from ${data.from}`);
        await this.handleIceCandidate(data.candidate, data.from);
      }
    });
  }

  // Create or get peer connection for a specific user
  getPeerConnection(targetUserId) {
    if (!this.peerConnections[targetUserId]) {
      console.log(`WebRTC: Creating new peer connection for ${targetUserId}`);
      this.peerConnections[targetUserId] = this._createPeerConnectionInternal(targetUserId);
    }
    return this.peerConnections[targetUserId];
  }

  _createPeerConnectionInternal(targetUserId) {
    const peerConnection = new RTCPeerConnection(this.configuration);

    // Add local tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        try {
          peerConnection.addTrack(track, this.localStream);
          console.log(`WebRTC: Added local ${track.kind} track for ${targetUserId}`);
        } catch (error) {
          console.error(`WebRTC: Error adding local track for ${targetUserId}:`, error);
        }
      });
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // console.log(`WebRTC: Sending ICE candidate to ${targetUserId}`);
        WebSocketService.sendIceCandidate(event.candidate, targetUserId);
      }
    };

    // Handle incoming tracks
    peerConnection.ontrack = (event) => {
      console.log(`WebRTC: Received remote track from ${targetUserId}`, event.track, event.streams);
      const [remoteStream] = event.streams;
      if (remoteStream) {
         this.onTrackCallbacks.forEach(callback => {
             // Pass targetUserId to identify whose stream it is
            callback(targetUserId, remoteStream);
         });
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      console.log(`WebRTC: Connection state change for ${targetUserId}: ${state}`);
      if (state === 'disconnected' || state === 'failed' || state === 'closed') {
        this.handleDisconnect(targetUserId);
      }
    };
    
    peerConnection.oniceconnectionstatechange = () => {
        console.log(`WebRTC: ICE Connection state change for ${targetUserId}: ${peerConnection.iceConnectionState}`);
    };

    return peerConnection;
  }

  // Call this when a new participant joins or when initiating calls
  async callUser(targetUserId) {
    if (targetUserId === this.userId || !this.isInitialized) return;
    console.log(`WebRTC: Initiating call to ${targetUserId}`);
    const peerConnection = this.getPeerConnection(targetUserId);

    try {
        // Create offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        console.log(`WebRTC: Sending offer to ${targetUserId}`);
        WebSocketService.sendOffer(offer, targetUserId);
    } catch (error) {
        console.error(`WebRTC: Error creating offer for ${targetUserId}:`, error);
    }
  }

  // Handle an incoming offer
  async handleOffer(offer, fromUserId) {
    if (!this.isInitialized) await this.initialize();
    const peerConnection = this.getPeerConnection(fromUserId);
    
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      console.log(`WebRTC: Set remote description for offer from ${fromUserId}`);
      
      // Create answer
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      console.log(`WebRTC: Sending answer to ${fromUserId}`);
      WebSocketService.sendAnswer(answer, fromUserId);
    } catch (error) {
        console.error(`WebRTC: Error handling offer from ${fromUserId}:`, error);
    }
  }

  // Handle an incoming answer
  async handleAnswer(answer, fromUserId) {
    const peerConnection = this.getPeerConnection(fromUserId);
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      console.log(`WebRTC: Set remote description for answer from ${fromUserId}`);
    } catch (error) {
        console.error(`WebRTC: Error handling answer from ${fromUserId}:`, error);
    }
  }

  // Handle an incoming ICE candidate
  async handleIceCandidate(candidate, fromUserId) {
    const peerConnection = this.getPeerConnection(fromUserId);
    try {
      if (candidate) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        // console.log(`WebRTC: Added ICE candidate from ${fromUserId}`);
      }
    } catch (error) {
      // Ignore benign errors during candidate handling
      if (!error.message.includes("Error processing ICE candidate")) {
           console.warn(`WebRTC: Error adding ICE candidate from ${fromUserId}:`, error);
      }
    }
  }

  // Handle a participant leaving or disconnecting
  handleDisconnect(userIdToDisconnect) {
      console.log(`WebRTC: Handling disconnect for ${userIdToDisconnect}`);
      const peerConnection = this.peerConnections[userIdToDisconnect];
      if (peerConnection) {
          peerConnection.close();
          delete this.peerConnections[userIdToDisconnect];
          console.log(`WebRTC: Closed peer connection for ${userIdToDisconnect}`);
      }
      // Notify listeners that participant left
      this.onParticipantLeftCallbacks.forEach(callback => {
          callback(userIdToDisconnect);
      });
  }

  setOnTrack(id, callback) {
    this.onTrackCallbacks.set(id, callback);
  }
  removeOnTrack(id) {
      this.onTrackCallbacks.delete(id);
  }

  setOnParticipantLeft(id, callback) {
    this.onParticipantLeftCallbacks.set(id, callback);
  }
  removeOnParticipantLeft(id) {
      this.onParticipantLeftCallbacks.delete(id);
  }

  toggleAudio(enable) {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = typeof enable === 'boolean' ? enable : !audioTrack.enabled;
        console.log(`WebRTC: Audio ${audioTrack.enabled ? 'enabled' : 'disabled'}`);
        return audioTrack.enabled;
      }
    }
    return false;
  }

  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  }

  async startScreenShare() {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true
      });
      
      // Replace video track in all peer connections
      Object.values(this.peerConnections).forEach(peerConnection => {
        const sender = peerConnection.getSenders().find(s => s.track.kind === 'video');
        if (sender) {
          sender.replaceTrack(this.screenStream.getVideoTracks()[0]);
        }
      });

      // Handle stream ending
      this.screenStream.getVideoTracks()[0].onended = () => {
        this.stopScreenShare();
      };
    } catch (error) {
      console.error('Error starting screen share:', error);
      throw error;
    }
  }

  async stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;

      // Restore video track in all peer connections
      Object.values(this.peerConnections).forEach(peerConnection => {
        const sender = peerConnection.getSenders().find(s => s.track.kind === 'video');
        if (sender && this.localStream) {
          sender.replaceTrack(this.localStream.getVideoTracks()[0]);
        }
      });
    }
  }

  disconnect() {
    console.log('WebRTC: Disconnecting all peers and stopping streams...');
    // Stop all local tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
      console.log('WebRTC: Local stream stopped.');
    }

    // Close all peer connections
    Object.keys(this.peerConnections).forEach(userId => {
      if (this.peerConnections[userId]) {
        this.peerConnections[userId].close();
        console.log(`WebRTC: Closed peer connection for ${userId}`);
      }
    });
    this.peerConnections = {};
    this.isInitialized = false; // Reset initialization state
    console.log('WebRTC: All peer connections closed.');
    
    // Clean up signaling listeners (optional, depends on WebSocketService lifecycle)
    // WebSocketService.removeMessageListener('offer');
    // WebSocketService.removeMessageListener('answer');
    // WebSocketService.removeMessageListener('ice-candidate');
  }

  cleanup() {
    console.log('WebRTC: Cleaning up service...');
    this.disconnect();
    this.onTrackCallbacks.clear();
    this.onParticipantLeftCallbacks.clear();
    this.roomId = null;
    this.userId = null;
    console.log('WebRTC: Cleanup complete.');
  }
}

export default new WebRTCService(); 