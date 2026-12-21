import React, { useEffect, useRef, useState } from 'react';
import { Box, Grid, IconButton, Paper, Typography } from '@mui/material';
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

const VideoRoom = ({ roomId, userId }) => {
  const [participants, setParticipants] = useState(new Map());
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const localVideoRef = useRef(null);

  useEffect(() => {
    const initializeRoom = async () => {
      try {
        // Initialize WebRTC
        await WebRTCService.initializeMedia();
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = WebRTCService.localStream;
        }

        // Connect to WebSocket
        await WebSocketService.connect(roomId, userId);

        // Set up WebSocket message handlers
        WebSocketService.setOnMessage(handleWebSocketMessage);

        // Set up WebRTC callbacks
        WebRTCService.setOnIceCandidate(handleIceCandidate);
        WebRTCService.setOnTrack(handleTrack);

      } catch (error) {
        console.error('Error initializing room:', error);
      }
    };

    initializeRoom();

    return () => {
      WebRTCService.cleanup();
      WebSocketService.disconnect();
    };
  }, [roomId, userId]);

  const handleWebSocketMessage = async (message) => {
    switch (message.type) {
      case 'offer':
        await WebRTCService.handleOffer(message.offer, message.from);
        break;
      case 'answer':
        await WebRTCService.handleAnswer(message.answer, message.from);
        break;
      case 'ice-candidate':
        await WebRTCService.handleIceCandidate(message.candidate, message.from);
        break;
      case 'participant-joined':
        handleParticipantJoined(message.userId);
        break;
      case 'participant-left':
        handleParticipantLeft(message.userId);
        break;
      default:
        console.warn('Unknown message type:', message.type);
    }
  };

  const handleIceCandidate = (candidate, peerId) => {
    WebSocketService.send({
      type: 'ice-candidate',
      candidate,
      to: peerId
    });
  };

  const handleTrack = (event, peerId) => {
    setParticipants(prev => {
      const newParticipants = new Map(prev);
      newParticipants.set(peerId, event.streams[0]);
      return newParticipants;
    });
  };

  const handleParticipantJoined = async (participantId) => {
    const offer = await WebRTCService.createOffer(participantId);
    WebSocketService.send({
      type: 'offer',
      offer,
      to: participantId
    });
  };

  const handleParticipantLeft = (participantId) => {
    WebRTCService.disconnectParticipant(participantId);
    setParticipants(prev => {
      const newParticipants = new Map(prev);
      newParticipants.delete(participantId);
      return newParticipants;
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
    if (isScreenSharing) {
      await WebRTCService.stopScreenShare();
    } else {
      await WebRTCService.startScreenShare();
    }
    setIsScreenSharing(!isScreenSharing);
  };

  const leaveRoom = () => {
    WebRTCService.cleanup();
    WebSocketService.disconnect();
    // Add navigation logic here
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Grid container spacing={2} sx={{ flex: 1, p: 2 }}>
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
        {Array.from(participants).map(([peerId, stream]) => (
          <Grid item xs={12} md={4} key={peerId}>
            <Paper sx={{ p: 1, height: '100%' }}>
              <video
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                srcObject={stream}
              />
              <Typography variant="caption" sx={{ position: 'absolute', bottom: 8, left: 8 }}>
                Participant {peerId}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Box sx={{ p: 2, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <IconButton onClick={toggleAudio} color={isAudioEnabled ? 'primary' : 'error'}>
          {isAudioEnabled ? <Mic /> : <MicOff />}
        </IconButton>
        <IconButton onClick={toggleVideo} color={isVideoEnabled ? 'primary' : 'error'}>
          {isVideoEnabled ? <Videocam /> : <VideocamOff />}
        </IconButton>
        <IconButton onClick={toggleScreenShare} color={isScreenSharing ? 'primary' : 'default'}>
          {isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
        </IconButton>
        <IconButton onClick={leaveRoom} color="error">
          <CallEnd />
        </IconButton>
      </Box>
    </Box>
  );
};

export default VideoRoom; 