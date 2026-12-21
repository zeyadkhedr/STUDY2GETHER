import React, { useState, useEffect, useRef } from 'react';
import { Box, IconButton, Tooltip, Typography, Paper } from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import { styled } from '@mui/material/styles';
import WebRTCService from '../../services/WebRTCService';
import SignalingService from '../../services/SignalingService';

const VoiceContainer = styled(Paper)(({ theme }) => ({
  position: 'absolute',
  bottom: theme.spacing(2),
  right: theme.spacing(2),
  padding: theme.spacing(1),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(1),
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
  zIndex: 1000,
}));

const VoiceChat = () => {
  const [isMuted, setIsMuted] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const localStreamRef = useRef(null);
  const remoteAudioRefs = useRef({});

  useEffect(() => {
    // Initialize WebRTC
    const initializeWebRTC = async () => {
      try {
        const stream = await WebRTCService.initialize();
        localStreamRef.current = stream;
      } catch (error) {
        console.error('Error accessing microphone:', error);
      }
    };

    initializeWebRTC();

    // Set up WebRTC callbacks
    WebRTCService.setOnTrack((peerId, stream) => {
      if (!remoteAudioRefs.current[peerId]) {
        const audio = new Audio();
        audio.srcObject = stream;
        audio.autoplay = true;
        remoteAudioRefs.current[peerId] = audio;
      }
    });

    WebRTCService.setOnParticipantLeft((peerId) => {
      if (remoteAudioRefs.current[peerId]) {
        remoteAudioRefs.current[peerId].srcObject = null;
        delete remoteAudioRefs.current[peerId];
      }
      setParticipants(prev => prev.filter(p => p !== peerId));
    });

    // Set up Signaling callbacks
    SignalingService.setOnOffer(async (from, offer) => {
      try {
        const pc = WebRTCService.createPeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        SignalingService.sendAnswer(from, answer);
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    });

    SignalingService.setOnAnswer(async (from, answer) => {
      try {
        const pc = WebRTCService.peerConnections[from];
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (error) {
        console.error('Error handling answer:', error);
      }
    });

    SignalingService.setOnIceCandidate(async (from, candidate) => {
      try {
        const pc = WebRTCService.peerConnections[from];
        if (pc) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (error) {
        console.error('Error handling ICE candidate:', error);
      }
    });

    SignalingService.setOnParticipantJoined((userId) => {
      setParticipants(prev => [...prev, userId]);
    });

    SignalingService.setOnParticipantLeft((userId) => {
      setParticipants(prev => prev.filter(p => p !== userId));
    });

    return () => {
      // Cleanup
      WebRTCService.cleanup();
      SignalingService.disconnect();
      Object.values(remoteAudioRefs.current).forEach(audio => {
        audio.srcObject = null;
      });
    };
  }, []);

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const handleConnect = async () => {
    try {
      // Generate a random user ID for demo purposes
      const userId = Math.random().toString(36).substr(2, 9);
      
      // Connect to signaling server
      SignalingService.connect(userId);
      setIsConnected(true);
    } catch (error) {
      console.error('Error connecting to voice chat:', error);
    }
  };

  const handleDisconnect = () => {
    WebRTCService.disconnect();
    SignalingService.disconnect();
    setParticipants([]);
    setIsConnected(false);
  };

  return (
    <VoiceContainer>
      <Typography variant="subtitle2" color="textSecondary">
        Voice Chat
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Tooltip title={isMuted ? "Unmute" : "Mute"}>
          <IconButton
            onClick={toggleMute}
            color={isMuted ? "error" : "primary"}
            size="small"
          >
            {isMuted ? <MicOffIcon /> : <MicIcon />}
          </IconButton>
        </Tooltip>
        <Tooltip title={isConnected ? "Disconnect" : "Connect"}>
          <IconButton
            onClick={isConnected ? handleDisconnect : handleConnect}
            color={isConnected ? "error" : "primary"}
            size="small"
          >
            {isConnected ? <VolumeOffIcon /> : <VolumeUpIcon />}
          </IconButton>
        </Tooltip>
      </Box>
      {participants.length > 0 && (
        <Typography variant="caption" color="textSecondary">
          {participants.length} participant{participants.length !== 1 ? 's' : ''}
        </Typography>
      )}
    </VoiceContainer>
  );
};

export default VoiceChat; 