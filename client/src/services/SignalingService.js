class SignalingService {
  constructor() {
    this.socket = null;
    this.onOffer = null;
    this.onAnswer = null;
    this.onIceCandidate = null;
    this.onParticipantJoined = null;
    this.onParticipantLeft = null;
  }

  connect(userId) {
    this.socket = new WebSocket(`ws://localhost:3002/signaling/${userId}`);

    this.socket.onopen = () => {
      console.log('Connected to signaling server');
      // Send user ID to server
      this.socket.send(JSON.stringify({
        type: 'join',
        userId: userId
      }));
    };

    this.socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'offer':
          if (this.onOffer) {
            this.onOffer(message.from, message.offer);
          }
          break;
        case 'answer':
          if (this.onAnswer) {
            this.onAnswer(message.from, message.answer);
          }
          break;
        case 'ice-candidate':
          if (this.onIceCandidate) {
            this.onIceCandidate(message.from, message.candidate);
          }
          break;
        case 'participant-joined':
          if (this.onParticipantJoined) {
            this.onParticipantJoined(message.userId);
          }
          break;
        case 'participant-left':
          if (this.onParticipantLeft) {
            this.onParticipantLeft(message.userId);
          }
          break;
        default:
          console.warn('Unknown message type:', message.type);
      }
    };

    this.socket.onclose = () => {
      console.log('Disconnected from signaling server');
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  sendOffer(to, offer) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'offer',
        to: to,
        offer: offer
      }));
    }
  }

  sendAnswer(to, answer) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'answer',
        to: to,
        answer: answer
      }));
    }
  }

  sendIceCandidate(to, candidate) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'ice-candidate',
        to: to,
        candidate: candidate
      }));
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  setOnOffer(callback) {
    this.onOffer = callback;
  }

  setOnAnswer(callback) {
    this.onAnswer = callback;
  }

  setOnIceCandidate(callback) {
    this.onIceCandidate = callback;
  }

  setOnParticipantJoined(callback) {
    this.onParticipantJoined = callback;
  }

  setOnParticipantLeft(callback) {
    this.onParticipantLeft = callback;
  }
}

export default new SignalingService(); 