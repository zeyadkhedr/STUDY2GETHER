import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, Grid, IconButton, Paper, Typography } from '@mui/material';
import {
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  StopScreenShare,
  CallEnd
} from '@mui/icons-material';
import WebRTCService from '../../services/WebRTCService';
import WebSocketService from '../../services/WebSocketService';

const VideoCall = ({ roomId, userId }) => {
  const localVideoRef = useRef(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  useEffect(() => {
    const initializeCall = async () => {
      try {
        // Initialize local media
        const localStream = await WebRTCService.initializeMedia();
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = localStream;
        }

        // Connect to WebSocket server
        WebSocketService.connect(roomId, userId);

        // Set up WebSocket message handlers
        WebSocketService.onMessage('offer', handleOffer);
        WebSocketService.onMessage('answer', handleAnswer);
        WebSocketService.onMessage('ice-candidate', handleIceCandidate);
        WebSocketService.onMessage('user-joined', handleUserJoined);
        WebSocketService.onMessage('user-left', handleUserLeft);

        // Join the room
        WebSocketService.sendJoinRoom(roomId, userId);
      } catch (error) {
        console.error('Error initializing call:', error);
      }
    };

    initializeCall();

    return () => {
      WebSocketService.disconnect();
      WebRTCService.cleanup();
    };
  }, [roomId, userId]);

  const handleOffer = async ({ offer, fromUserId }) => {
    try {
      const peerConnection = WebRTCService.createPeerConnection();
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      WebSocketService.sendAnswer(answer, fromUserId);
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  };

  const handleAnswer = async ({ answer, fromUserId }) => {
    try {
      const peerConnection = WebRTCService.peerConnections[fromUserId];
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      }
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  };

  const handleIceCandidate = async ({ candidate, fromUserId }) => {
    try {
      const peerConnection = WebRTCService.peerConnections[fromUserId];
      if (peerConnection) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
    }
  };

  const handleUserJoined = async ({ userId: newUserId }) => {
    try {
      const peerConnection = WebRTCService.createPeerConnection();
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      WebSocketService.sendOffer(offer, newUserId);
    } catch (error) {
      console.error('Error handling user joined:', error);
    }
  };

  const handleUserLeft = ({ userId: leftUserId }) => {
    WebRTCService.disconnectParticipant(leftUserId);
    setRemoteStreams(prev => {
      const newStreams = { ...prev };
      delete newStreams[leftUserId];
      return newStreams;
    });
  };

  const toggleAudio = () => {
    WebRTCService.toggleAudio();
    setIsAudioEnabled(!isAudioEnabled);
  };

  const toggleVideo = () => {
    WebRTCService.toggleVideo();
    setIsVideoEnabled(!isVideoEnabled);
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        await WebRTCService.startScreenShare();
      } else {
        await WebRTCService.stopScreenShare();
      }
      setIsScreenSharing(!isScreenSharing);
    } catch (error) {
      console.error('Error toggling screen share:', error);
    }
  };

  const endCall = () => {
    WebSocketService.sendLeaveRoom(roomId, userId);
    WebSocketService.disconnect();
    WebRTCService.cleanup();
  };

  return (
    <Box sx={{ height: '100vh', p: 2 }}>
      <Grid container spacing={2} sx={{ height: '100%' }}>
        {/* Local Video */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 1, height: '100%' }}>
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <Typography variant="caption" sx={{ position: 'absolute', bottom: 8, left: 8 }}>
              You
            </Typography>
          </Paper>
        </Grid>

        {/* Remote Videos */}
        <Grid item xs={12} md={8}>
          <Grid container spacing={2}>
            {Object.entries(remoteStreams).map(([userId, stream]) => (
              <Grid item xs={12} sm={6} key={userId}>
                <Paper sx={{ p: 1, height: '100%' }}>
                  <video
                    autoPlay
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    ref={el => {
                      if (el) el.srcObject = stream;
                    }}
                  />
                  <Typography variant="caption" sx={{ position: 'absolute', bottom: 8, left: 8 }}>
                    User {userId}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Controls */}
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 2 }}>
            <IconButton onClick={toggleAudio} color={isAudioEnabled ? 'primary' : 'error'}>
              {isAudioEnabled ? <Mic /> : <MicOff />}
            </IconButton>
            <IconButton onClick={toggleVideo} color={isVideoEnabled ? 'primary' : 'error'}>
              {isVideoEnabled ? <Videocam /> : <VideocamOff />}
            </IconButton>
            <IconButton onClick={toggleScreenShare} color={isScreenSharing ? 'primary' : 'default'}>
              {isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
            </IconButton>
            <IconButton onClick={endCall} color="error">
              <CallEnd />
            </IconButton>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default VideoCall; 