import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Box, IconButton, Tooltip, Typography, Chip, Alert } from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import PersonIcon from '@mui/icons-material/Person';
import { styled } from '@mui/material/styles';

const VoiceControlsContainer = styled(Box)(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(2),
  top: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  padding: theme.spacing(1),
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
  zIndex: 1000,
}));

const VoiceControls = ({ roomId, userId }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [localStream, setLocalStream] = useState(null);
  const [peerConnections, setPeerConnections] = useState({});
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [debugInfo, setDebugInfo] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState(new Set());
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);

  const connectWebSocket = useCallback(() => {
    // Clear any existing connection
    if (wsRef.current) {
      wsRef.current.close();
    }

    // Clear any existing reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    // Get the current hostname and protocol
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname;
    const wsUrl = `${protocol}//${hostname}:5000`;

    setDebugInfo(`Attempting to connect to ${wsUrl}`);
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus('connected');
        setDebugInfo('WebSocket connected successfully');
        // Send registration message
        ws.send(JSON.stringify({
          type: 'register',
          userId: userId,
          roomId: roomId
        }));
      };

      ws.onclose = (event) => {
        setWsStatus('disconnected');
        setDebugInfo(`WebSocket closed (code: ${event.code}, reason: ${event.reason}) - attempting to reconnect...`);
        
        // Clear participants when disconnected
        setParticipants([]);
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.CLOSED) {
            setDebugInfo('Reconnecting to WebSocket...');
            connectWebSocket();
          }
        }, 3000);
      };

      ws.onerror = (error) => {
        setWsStatus('error');
        setDebugInfo(`WebSocket error: ${error.message || 'Unknown error'}`);
        console.error('WebSocket error:', error);
      };

      ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('Received message:', data.type, data);
          setDebugInfo(`Received message: ${data.type}`);

          switch (data.type) {
            case 'participant-list':
              console.log('Updating participants:', data.participants);
              setParticipants(data.participants);
              setDebugInfo(`Participants updated: ${data.participants.join(', ')}`);
              break;

            case 'offer':
              await handleOffer(data);
              break;

            case 'answer':
              await handleAnswer(data);
              break;

            case 'ice-candidate':
              await handleIceCandidate(data);
              break;
          }
        } catch (error) {
          setDebugInfo(`Error processing message: ${error.message}`);
          console.error('Error processing message:', error);
        }
      };
    } catch (error) {
      setDebugInfo(`Error creating WebSocket: ${error.message}`);
      console.error('Error creating WebSocket:', error);
    }
  }, [roomId, userId]);

  useEffect(() => {
    connectWebSocket();

    // Initialize local audio stream
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        setLocalStream(stream);
        setDebugInfo('Microphone access granted');
      })
      .catch(error => {
        setDebugInfo(`Microphone error: ${error.message}`);
        console.error('Error accessing microphone:', error);
      });

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      Object.values(peerConnections).forEach(pc => pc.close());
    };
  }, [connectWebSocket]);

  useEffect(() => {
    if (localStream) {
      // Set up audio analysis for voice activity detection
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(localStream);
      source.connect(analyserRef.current);
      
      const checkVoiceActivity = () => {
        if (analyserRef.current) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setIsSpeaking(average > 30); // Adjust threshold as needed
        }
        requestAnimationFrame(checkVoiceActivity);
      };
      
      checkVoiceActivity();
    }

    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [localStream]);

  const handleOffer = async (data) => {
    setDebugInfo(`Creating peer connection for ${data.from}`);
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
      ]
    });

    // Add local stream to peer connection
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }

    // Set up event handlers
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        wsRef.current.send(JSON.stringify({
          type: 'ice-candidate',
          target: data.from,
          candidate: event.candidate
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      setDebugInfo(`Connection state with ${data.from}: ${pc.connectionState}`);
    };

    pc.ontrack = (event) => {
      setDebugInfo(`Received audio stream from ${data.from}`);
      const audio = new Audio();
      audio.srcObject = event.streams[0];
      
      // Set up voice activity detection for remote streams
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(event.streams[0]);
      source.connect(analyser);
      
      const checkRemoteVoiceActivity = () => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        
        setActiveSpeakers(prev => {
          const newSet = new Set(prev);
          if (average > 30) {
            newSet.add(data.from);
          } else {
            newSet.delete(data.from);
          }
          return newSet;
        });
        
        requestAnimationFrame(checkRemoteVoiceActivity);
      };
      
      checkRemoteVoiceActivity();
      
      if (!isDeafened) {
        audio.play();
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    wsRef.current.send(JSON.stringify({
      type: 'answer',
      target: data.from,
      answer: answer
    }));

    setPeerConnections(prev => ({
      ...prev,
      [data.from]: pc
    }));
  };

  const handleAnswer = async (data) => {
    const pc = peerConnections[data.from];
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      setDebugInfo(`Answer received from ${data.from}`);
    }
  };

  const handleIceCandidate = async (data) => {
    const pc = peerConnections[data.from];
    if (pc) {
      await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      setDebugInfo(`ICE candidate received from ${data.from}`);
    }
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
      setDebugInfo(`Microphone ${!isMuted ? 'muted' : 'unmuted'}`);
    }
  };

  const toggleDeafen = () => {
    setIsDeafened(!isDeafened);
    setDebugInfo(`Speakers ${!isDeafened ? 'deafened' : 'undeafened'}`);
  };

  return (
    <VoiceControlsContainer>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Chip
          icon={wsStatus === 'connected' ? <WifiIcon /> : <WifiOffIcon />}
          label={wsStatus}
          color={wsStatus === 'connected' ? 'success' : 'error'}
          size="small"
        />
        <Typography variant="caption">
          Room: {roomId}
        </Typography>
      </Box>

      <Tooltip title={isMuted ? "Unmute" : "Mute"}>
        <IconButton 
          onClick={toggleMute} 
          color={isMuted ? "error" : isSpeaking ? "success" : "primary"}
          sx={{
            animation: isSpeaking ? 'pulse 1s infinite' : 'none',
            '@keyframes pulse': {
              '0%': { transform: 'scale(1)' },
              '50%': { transform: 'scale(1.1)' },
              '100%': { transform: 'scale(1)' }
            }
          }}
        >
          {isMuted ? <MicOffIcon /> : <MicIcon />}
        </IconButton>
      </Tooltip>

      <Tooltip title={isDeafened ? "Undeafen" : "Deafen"}>
        <IconButton onClick={toggleDeafen} color={isDeafened ? "error" : "primary"}>
          {isDeafened ? <VolumeOffIcon /> : <VolumeUpIcon />}
        </IconButton>
      </Tooltip>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonIcon fontSize="small" />
        <Typography variant="caption">
          {participants.length} participants
        </Typography>
      </Box>

      {activeSpeakers.size > 0 && (
        <Typography variant="caption" color="success.main">
          Active speakers: {Array.from(activeSpeakers).join(', ')}
        </Typography>
      )}

      <Alert severity="info" sx={{ mt: 1 }}>
        <Typography variant="caption">
          {debugInfo}
        </Typography>
      </Alert>
    </VoiceControlsContainer>
  );
};

export default VoiceControls; 