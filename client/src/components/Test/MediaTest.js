import React, { useState, useEffect, useRef } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Button,
  IconButton,
  TextField,
  Chip,
  Alert,
  Divider
} from '@mui/material';
import {
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  StopScreenShare,
  CallEnd,
  Refresh
} from '@mui/icons-material';
import WebRTCService from '../../services/WebRTCService';
import SignalingService from '../../services/SignalingService';

const MediaTest = () => {
  const [userId, setUserId] = useState(Math.random().toString(36).substr(2, 9));
  const [roomId, setRoomId] = useState('test-room');
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [debugInfo, setDebugInfo] = useState([]);
  const [error, setError] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef({});

  useEffect(() => {
    const initializeMedia = async () => {
      try {
        const stream = await WebRTCService.initialize();
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        addDebugInfo('Media initialized successfully');
      } catch (error) {
        setError('Failed to initialize media: ' + error.message);
        addDebugInfo('Media initialization failed: ' + error.message);
      }
    };

    initializeMedia();

    // Set up WebRTC callbacks
    WebRTCService.setOnTrack((peerId, stream) => {
      addDebugInfo(`Received stream from peer ${peerId}`);
      if (!remoteVideoRefs.current[peerId]) {
        const video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = stream;
        remoteVideoRefs.current[peerId] = video;
        document.getElementById('remote-videos').appendChild(video);
      }
    });

    WebRTCService.setOnParticipantLeft((peerId) => {
      addDebugInfo(`Peer ${peerId} left`);
      if (remoteVideoRefs.current[peerId]) {
        remoteVideoRefs.current[peerId].remove();
        delete remoteVideoRefs.current[peerId];
      }
      setParticipants(prev => prev.filter(p => p !== peerId));
    });

    // Set up Signaling callbacks
    SignalingService.setOnOffer(async (from, offer) => {
      try {
        addDebugInfo(`Received offer from ${from}`);
        const pc = WebRTCService.createPeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        SignalingService.sendAnswer(from, answer);
        addDebugInfo(`Sent answer to ${from}`);
      } catch (error) {
        addDebugInfo(`Error handling offer: ${error.message}`);
      }
    });

    SignalingService.setOnAnswer(async (from, answer) => {
      try {
        addDebugInfo(`Received answer from ${from}`);
        const pc = WebRTCService.peerConnections[from];
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (error) {
        addDebugInfo(`Error handling answer: ${error.message}`);
      }
    });

    SignalingService.setOnIceCandidate(async (from, candidate) => {
      try {
        addDebugInfo(`Received ICE candidate from ${from}`);
        const pc = WebRTCService.peerConnections[from];
        if (pc) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (error) {
        addDebugInfo(`Error handling ICE candidate: ${error.message}`);
      }
    });

    SignalingService.setOnParticipantJoined((userId) => {
      addDebugInfo(`Participant joined: ${userId}`);
      setParticipants(prev => [...prev, userId]);
    });

    SignalingService.setOnParticipantLeft((userId) => {
      addDebugInfo(`Participant left: ${userId}`);
      setParticipants(prev => prev.filter(p => p !== userId));
    });

    return () => {
      WebRTCService.cleanup();
      SignalingService.disconnect();
      Object.values(remoteVideoRefs.current).forEach(video => video.remove());
    };
  }, []);

  const addDebugInfo = (message) => {
    setDebugInfo(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const handleConnect = async () => {
    try {
      addDebugInfo(`Connecting to room ${roomId} as user ${userId}`);
      SignalingService.connect(userId);
      setIsConnected(true);
    } catch (error) {
      setError('Failed to connect: ' + error.message);
      addDebugInfo('Connection failed: ' + error.message);
    }
  };

  const handleDisconnect = () => {
    addDebugInfo('Disconnecting...');
    WebRTCService.disconnect();
    SignalingService.disconnect();
    setParticipants([]);
    setIsConnected(false);
  };

  const toggleMute = () => {
    WebRTCService.toggleAudio();
    setIsMuted(!isMuted);
    addDebugInfo(`Microphone ${!isMuted ? 'muted' : 'unmuted'}`);
  };

  const toggleVideo = () => {
    WebRTCService.toggleVideo();
    setIsVideoEnabled(!isVideoEnabled);
    addDebugInfo(`Video ${!isVideoEnabled ? 'enabled' : 'disabled'}`);
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        await WebRTCService.startScreenShare();
        addDebugInfo('Screen sharing started');
      } else {
        await WebRTCService.stopScreenShare();
        addDebugInfo('Screen sharing stopped');
      }
      setIsScreenSharing(!isScreenSharing);
    } catch (error) {
      setError('Failed to toggle screen share: ' + error.message);
      addDebugInfo('Screen share toggle failed: ' + error.message);
    }
  };

  const handleRefresh = () => {
    setUserId(Math.random().toString(36).substr(2, 9));
    addDebugInfo('Generated new user ID');
  };

  return (
    <Container maxWidth="lg">
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" gutterBottom>
          Media Test
        </Typography>

        <Grid container spacing={3}>
          {/* Controls */}
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Room ID"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                fullWidth
              />
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  label="User ID"
                  value={userId}
                  disabled
                  fullWidth
                />
                <IconButton onClick={handleRefresh} color="primary">
                  <Refresh />
                </IconButton>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  onClick={isConnected ? handleDisconnect : handleConnect}
                  color={isConnected ? "error" : "primary"}
                  fullWidth
                >
                  {isConnected ? "Disconnect" : "Connect"}
                </Button>
              </Box>

              <Divider />

              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                <IconButton onClick={toggleMute} color={isMuted ? "error" : "primary"}>
                  {isMuted ? <MicOff /> : <Mic />}
                </IconButton>
                <IconButton onClick={toggleVideo} color={isVideoEnabled ? "primary" : "error"}>
                  {isVideoEnabled ? <Videocam /> : <VideocamOff />}
                </IconButton>
                <IconButton onClick={toggleScreenShare} color={isScreenSharing ? "primary" : "default"}>
                  {isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
                </IconButton>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Participants ({participants.length})
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {participants.map(participant => (
                    <Chip
                      key={participant}
                      label={participant}
                      color="primary"
                      size="small"
                    />
                  ))}
                </Box>
              </Box>
            </Box>
          </Grid>

          {/* Video Area */}
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ position: 'relative', width: '100%', height: '300px', bgcolor: 'black' }}>
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    position: 'absolute',
                    bottom: 8,
                    left: 8,
                    color: 'white',
                    bgcolor: 'rgba(0,0,0,0.5)',
                    p: 0.5,
                    borderRadius: 1
                  }}
                >
                  You ({userId})
                </Typography>
              </Box>

              <Box
                id="remote-videos"
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 2,
                  minHeight: '200px'
                }}
              />
            </Box>
          </Grid>

          {/* Debug Info */}
          <Grid item xs={12}>
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Debug Information
              </Typography>
              <Box sx={{ maxHeight: '200px', overflow: 'auto', bgcolor: '#f5f5f5', p: 1 }}>
                {debugInfo.map((info, index) => (
                  <Typography key={index} variant="caption" component="div">
                    {info}
                  </Typography>
                ))}
              </Box>
            </Box>
          </Grid>
        </Grid>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </Paper>
    </Container>
  );
};

export default MediaTest; 