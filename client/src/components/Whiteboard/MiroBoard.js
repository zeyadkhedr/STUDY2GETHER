import React, { useRef, useState, useEffect, useCallback, forwardRef } from 'react';
import { Box, Paper, IconButton, Tooltip, Slider, Typography, Alert, Snackbar, Modal, AppBar, Toolbar as MuiToolbar, Button, useTheme } from '@mui/material';
import { styled } from '@mui/material/styles';
import PanToolIcon from '@mui/icons-material/PanTool';
import CreateIcon from '@mui/icons-material/Create';
import BrushIcon from '@mui/icons-material/Brush';
import DeleteIcon from '@mui/icons-material/Delete';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import LineWeightIcon from '@mui/icons-material/LineWeight';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { useTheme as useMuiTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import VoiceControls from './VoiceControls';
import RoomService from '../../services/RoomService';
import WebRTCService from '../../services/WebRTCService';
import SaveIcon from '@mui/icons-material/Save';
import BoardService from '../../services/BoardService';
import WebSocketService from '../../services/WebSocketService';
import { CircularProgress } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import PDFSummarizer from '../PDF/PDFSummarizer';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import SummarizeIcon from '@mui/icons-material/Summarize';
import LocalAuth from '../../utils/api';

const colors = [
  '#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#808080', '#800000', '#008000', '#800080', '#008080', '#000080', '#C0C0C0', '#FFA500', '#A52A2A'
];

const GridCanvas = styled('canvas')({
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  zIndex: 1,
  backgroundColor: '#fafbfc',
  backgroundImage:
    'linear-gradient(to right, #e0e0e0 1px, transparent 1px), linear-gradient(to bottom, #e0e0e0 1px, transparent 1px)',
  backgroundSize: '32px 32px',
});

const CanvasContainer = styled(Box)(({ theme }) => ({
  position: 'fixed',
  top: 64, // Account for AppBar height
  left: 56, // Account for VerticalToolbar width
  right: 0,
  bottom: 0,
  overflow: 'hidden',
  zIndex: 1,
  
  // Adjust for smaller screens
  [theme.breakpoints.down('sm')]: {
    left: 48, // Smaller left toolbar on mobile
    top: 56, // Smaller AppBar on mobile
  }
}));

const VerticalToolbar = styled(Box)(({ theme }) => ({
  position: 'fixed',
  left: 0,
  top: 64,
  width: 56,
  height: 'calc(100vh - 64px)', // Full height minus AppBar
  overflowY: 'auto', // Allow scrolling if content is too tall
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(1),
  background: 'rgba(255,255,255,0.95)',
  borderRadius: '0 16px 16px 0',
  boxShadow: theme.shadows[2],
  zIndex: 10,
  padding: theme.spacing(1, 0),
  
  // Add responsive styling for smaller screens
  [theme.breakpoints.down('sm')]: {
    width: 48,
    padding: theme.spacing(0.5, 0),
  }
}));

const ColorPicker = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(1),
  margin: theme.spacing(1, 0),
}));

const ColorButton = styled(Box)(({ color, selected, theme }) => ({
  width: 24,
  height: 24,
  backgroundColor: color,
  borderRadius: '50%',
  cursor: 'pointer',
  border: selected ? `2px solid ${theme.palette.primary.main}` : '2px solid #fff',
  boxShadow: theme.shadows[1],
  transition: 'transform 0.1s',
  '&:hover': {
    transform: 'scale(1.15)',
  },
}));

const PDFModal = styled(Modal)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
});

const VoiceBar = styled(Box)(({ theme }) => ({
  position: 'fixed',
  left: '50%',
  bottom: 24,
  transform: 'translateX(-50%)',
  background: 'rgba(255,255,255,0.95)',
  boxShadow: theme.shadows[2],
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  padding: theme.spacing(1, 3),
  borderRadius: 32,
  zIndex: 1001,
  
  // Responsive adjustments for small screens
  [theme.breakpoints.down('sm')]: {
    bottom: 12,
    padding: theme.spacing(0.5, 2),
    gap: theme.spacing(1),
    maxWidth: '90%'
  }
}));

// Component to render remote audio streams
const RemoteAudio = ({ userId, stream }) => {
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current && stream) {
      console.log(`Attaching remote stream for user ${userId} to audio element`);
      audioRef.current.srcObject = stream;
    } else {
        console.warn(`Audio ref or stream not available for user ${userId}`);
    }
    // Cleanup function to remove the stream when component unmounts
    return () => {
      if (audioRef.current) {
        audioRef.current.srcObject = null;
      }
    };
  }, [userId, stream]);

  return <audio ref={audioRef} autoPlay playsInline muted={false} data-user-id={userId} />; 
};

// Add a new styled component for text notes
const TextNoteContainer = styled(Paper)(({ theme }) => ({
  position: 'absolute',
  padding: theme.spacing(2),
  backgroundColor: '#fff9c4', // Light yellow background
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
  minWidth: '150px', // Keep minimum width for usability
  zIndex: 10,
  cursor: 'move',
  '&:hover': {
    boxShadow: theme.shadows[4],
  },
}));

const TextNoteHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing(1),
  borderBottom: '1px solid rgba(0,0,0,0.1)',
  paddingBottom: theme.spacing(0.5),
}));

const ResizeHandle = styled(Box)(({ theme, position }) => ({
  position: 'absolute',
  width: 8,
  height: 8,
  background: theme.palette.primary.main,
  borderRadius: '50%',
  opacity: 0.7,
  zIndex: 15,
  '&:hover': {
    opacity: 1,
    transform: 'scale(1.2)',
  },
  ...(position === 'top-left' && {
    top: -4,
    left: -4,
    cursor: 'nwse-resize',
  }),
  ...(position === 'top-right' && {
    top: -4,
    right: -4,
    cursor: 'nesw-resize',
  }),
  ...(position === 'bottom-left' && {
    bottom: -4,
    left: -4,
    cursor: 'nesw-resize',
  }),
  ...(position === 'bottom-right' && {
    bottom: -4,
    right: -4,
    cursor: 'nwse-resize',
  }),
  ...(position === 'top' && {
    top: -4,
    left: '50%',
    transform: 'translateX(-50%)',
    cursor: 'ns-resize',
  }),
  ...(position === 'right' && {
    top: '50%',
    right: -4,
    transform: 'translateY(-50%)',
    cursor: 'ew-resize',
  }),
  ...(position === 'bottom' && {
    bottom: -4,
    left: '50%',
    transform: 'translateX(-50%)',
    cursor: 'ns-resize',
  }),
  ...(position === 'left' && {
    top: '50%',
    left: -4,
    transform: 'translateY(-50%)',
    cursor: 'ew-resize',
  }),
}));

const ResizeOverlay = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  border: `2px dotted ${theme.palette.primary.main}`,
  pointerEvents: 'none',
  zIndex: 20,
}));

const EditableTextArea = styled('textarea')(({ theme }) => ({
  width: '100%',
  border: 'none',
  outline: 'none',
  backgroundColor: 'transparent',
  resize: 'none',
  fontFamily: theme.typography.body2.fontFamily,
  fontSize: theme.typography.body2.fontSize,
  lineHeight: theme.typography.body2.lineHeight,
  color: theme.typography.body2.color,
  padding: 0,
  margin: 0,
  overflow: 'auto',
  minHeight: '50px',
}));

const MiroBoard = forwardRef(({ roomId }, ref) => {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [participants, setParticipants] = useState([]);
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState([]);
  const [paths, setPaths] = useState([]);
  const [mode, setMode] = useState('draw');
  const [color, setColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(5);
  const [drawingTool, setDrawingTool] = useState('pen');
  const [eraserSize, setEraserSize] = useState(20);
  const [scale, setScale] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showEraserSize, setShowEraserSize] = useState(false);
  const [history, setHistory] = useState([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const requestRef = useRef();
  const previousTimeRef = useRef();
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [showPDFModal, setShowPDFModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [localUpdateInProgress, setLocalUpdateInProgress] = useState(false);
  const currentUser = LocalAuth.getCurrentUser();
  
  // Store text notes
  const [textNotes, setTextNotes] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({}); // Map userId -> MediaStream
  const allParticipantsRef = useRef(new Set()); // Keep track of all participant IDs
  
  // Add new state for dragging text notes
  const [isDraggingNote, setIsDraggingNote] = useState(false);
  const [activeDraggedNote, setActiveDraggedNote] = useState(null);
  const [notesComponentRef, setNotesComponentRef] = useState(null);
  
  // Add new state for resizing and editing
  const [isResizingNote, setIsResizingNote] = useState(false);
  const [activeResizedNote, setActiveResizedNote] = useState(null);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [activeEditedNote, setActiveEditedNote] = useState(null);
  
  // Add state for note selection
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [hoveredNoteId, setHoveredNoteId] = useState(null);
  
  // Add theme for direct color reference
  const theme = useMuiTheme();
  
  // Add this function near the top of the component
  const sendBoardUpdateWithNotes = (pathsData, notesData) => {
    if (!wsConnected || localUpdateInProgress || !currentUser) {
      console.log('Cannot send update: not connected or update in progress');
      return;
    }
    
    try {
      // Create a valid data structure
      const boardData = {
        paths: Array.isArray(pathsData) ? pathsData : [],
        notes: Array.isArray(notesData) ? notesData : []
      };
      
      console.log('Sending board update with notes:', 
        boardData.paths.length + ' paths, ' + 
        boardData.notes.length + ' notes'
      );
      
      // Send the update
      WebSocketService.sendBoardUpdate(boardData, currentUser.id, roomId);
    } catch (err) {
      console.error('Error sending board update:', err);
    }
  };

  // Update the addTextNote function to use the new sync method
  const addTextNote = (text, x, y, source = 'manual') => {
    const newNote = {
      id: Date.now(),
      text,
      x: x || window.innerWidth / 2,
      y: y || window.innerHeight / 2,
      source,
      width: 250,
      height: 150,
    };
    
    const updatedNotes = [...textNotes, newNote];
    setTextNotes(updatedNotes);
    
    // Broadcast to all users
    sendBoardUpdateWithNotes([...paths], updatedNotes);
    
    setSnackbar({
      open: true,
      message: source === 'pdf-summary' ? 'PDF summary added to whiteboard' : 'Note added',
      severity: 'success'
    });
  };

  // Update the handleNoteMouseUp to broadcast note position changes
  const handleNoteMouseUp = () => {
    if (isDraggingNote && activeDraggedNote) {
      // Broadcast the updated note positions
      sendBoardUpdateWithNotes([...paths], [...textNotes]);
      
      setIsDraggingNote(false);
      setActiveDraggedNote(null);
    }
  };

  // Update the handleNoteResizeUp function
  const handleNoteResizeUp = () => {
    if (isResizingNote && activeResizedNote) {
      // Broadcast the updated note dimensions
      sendBoardUpdateWithNotes([...paths], [...textNotes]);
      
      setIsResizingNote(false);
      setActiveResizedNote(null);
    }
  };

  // Update the handleEndEditNote function
  const handleEndEditNote = () => {
    if (isEditingNote) {
      // Broadcast the updated note content
      sendBoardUpdateWithNotes([...paths], [...textNotes]);
      
      setIsEditingNote(false);
      setActiveEditedNote(null);
    }
  };

  // Update the handleDeleteNote function
  const handleDeleteNote = (e, noteId) => {
    e.stopPropagation();
    const updatedNotes = textNotes.filter(note => note.id !== noteId);
    setTextNotes(updatedNotes);
    
    // Broadcast the deletion
    sendBoardUpdateWithNotes([...paths], updatedNotes);
  };

  // Add/fix the handleMouseUp function
  const handleMouseUp = useCallback(() => {
    // Reset panning state
    if (isPanning) {
      setIsPanning(false);
      setLastPosition({ x: 0, y: 0 });
    }

    // Reset drawing state
    setIsDrawing(false);

    if (mode === 'draw' && currentPath.length > 0) {
      // Create properly formatted path object
      const formattedPath = {
        points: currentPath,
        color: color,
        strokeWidth: drawingTool === 'eraser' ? eraserSize : strokeWidth,
        tool: drawingTool
      };
      
      const newPaths = [...paths, formattedPath];
      setPaths(newPaths);
      
      // Add to history for undo/redo
      const newHistory = [...history.slice(0, historyIndex + 1), newPaths];
      setHistory(newHistory);
      setHistoryIndex(historyIndex + 1);
      
      // Broadcast the update to other users
      if (wsConnected && !localUpdateInProgress && currentUser) {
        WebSocketService.sendBoardUpdate(newPaths, currentUser.id, roomId);
      }
    }
    
    setCurrentPath([]);
  }, [
    mode, 
    currentPath, 
    color, 
    drawingTool, 
    eraserSize, 
    strokeWidth, 
    paths, 
    history, 
    historyIndex, 
    wsConnected, 
    localUpdateInProgress, 
    currentUser, 
    roomId,
    isPanning
  ]);

  // Restore drag and drop event handlers
  const handleBoardDragOver = (e) => {
    // Prevent default to allow drop
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleBoardDrop = (e) => {
    e.preventDefault();
    
    // Get the drop position, adjusted for canvas offset and scale
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    
    // Check if this is a PDF summary drop
    try {
      const pdfSummaryData = e.dataTransfer.getData("application/pdf-summary");
      
      if (pdfSummaryData) {
        const data = JSON.parse(pdfSummaryData);
        
        // Add the PDF summary as a text note
        addTextNote(data.content, x, y, 'pdf-summary');
        return;
      }
    } catch (err) {
      console.error("Error processing dropped PDF summary:", err);
    }
    
    // Check for plain text drops (fallback)
    const text = e.dataTransfer.getData("text/plain");
    if (text) {
      addTextNote(text, x, y);
    }
  };

  // Update useEffect to include drag and drop event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Add all needed event listeners back
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel);
    
    // Add drag and drop event listeners
    canvas.addEventListener('dragover', handleBoardDragOver);
    canvas.addEventListener('drop', handleBoardDrop);

    // Remove event listeners on cleanup
    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mouseleave', handleMouseUp);
      canvas.removeEventListener('wheel', handleWheel);
      
      canvas.removeEventListener('dragover', handleBoardDragOver);
      canvas.removeEventListener('drop', handleBoardDrop);
    };
  }, [
    scale, 
    offset,
    isDrawing,
    isPanning,
    lastPosition,
    isCanvasReady,
    mode,
    handleMouseUp
  ]);

  // Update the handleClear function to use the new sync method
  const handleClear = () => {
    setPaths([]);

    // Add to history for undo/redo
    const newHistory = [...history.slice(0, historyIndex + 1), []];
    setHistory(newHistory);
    setHistoryIndex(historyIndex + 1);
    
    // Broadcast the update to other users with notes
    sendBoardUpdateWithNotes([], [...textNotes]);
  };

  // Update the handleSave function to save notes along with paths
  const handleSave = async () => {
    if (!roomId || !currentUser) {
      setSnackbar({
        open: true,
        message: 'Cannot save: missing room ID or user ID',
        severity: 'error'
      });
      return;
    }

    setIsSaving(true);
    try {
      // Create a combined board data structure with paths and notes
      const boardData = {
        paths: paths,
        notes: textNotes
      };
      
      await BoardService.saveBoard(roomId, boardData, currentUser.id);
      setSnackbar({
        open: true,
        message: 'Board saved successfully!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error saving board:', error);
      setSnackbar({
        open: true,
        message: 'Failed to save board. Please try again.',
        severity: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update the setupWebsockets function to handle notes
  const setupWebsockets = async (initialParticipants) => {
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    return new Promise((resolve, reject) => {
      let resolved = false;
      WebSocketService.onConnectionChange('miroboard', (isConnected, message) => {
        setWsConnected(isConnected);
        if (isConnected) {
          console.log('MiroBoard: WebSocket connected successfully');
          // Send join room only after connection is established
          WebSocketService.sendJoinRoom(roomId, currentUser.id);
          if (!resolved) {
            resolved = true;
            resolve(); // Resolve the promise on successful connection
          }
        } else {
          console.log('MiroBoard: WebSocket disconnected:', message || 'No reason provided');
          setSnackbar({
            open: true,
            message: `WebSocket disconnected: ${message || 'Connection lost'}`,
            severity: 'error'
          });
          if (!resolved) {
            resolved = true;
            reject(new Error(message || 'WebSocket connection failed')); // Reject on failure
          }
        }
      });

      // Listen for board updates (fix the handling of board data)
      WebSocketService.onMessage('board-update', (data) => {
        if (data.userId !== currentUser?.id) {
          console.log('MiroBoard: Received board update from another user:', data.userId);
          setLocalUpdateInProgress(true);
          
          try {
            // Check data structure safely
            const boardData = data.boardData;
            
            if (boardData) {
              // Handle paths
              if (boardData.paths && Array.isArray(boardData.paths)) {
                setPaths(boardData.paths);
              } else if (Array.isArray(boardData)) {
                // Legacy format
                setPaths(boardData);
              }
              
              // Handle notes
              if (boardData.notes && Array.isArray(boardData.notes)) {
                console.log('Notes received from other user:', boardData.notes.length);
                setTextNotes(boardData.notes);
              }
            }
          } catch (err) {
            console.error('Error processing board update:', err);
          } finally {
            setLocalUpdateInProgress(false);
          }
        }
      });

      // Listen for participant joins
      WebSocketService.onMessage('participant-joined', (data) => {
        if (data.userId !== currentUser?.id && !allParticipantsRef.current.has(data.userId)) {
          console.log('MiroBoard: Participant joined:', data.userId);
          allParticipantsRef.current.add(data.userId);
          setSnackbar({
            open: true,
            message: `User ${data.userId} joined the whiteboard`,
            severity: 'info'
          });
          
          // Send current board state to the new participant (with error handling)
          setTimeout(() => {
            try {
              console.log('Sending board state to new participant:', data.userId);
              console.log('Current notes:', textNotes.length);
              sendBoardUpdateWithNotes([...paths], [...textNotes]);
            } catch (err) {
              console.error('Error sending board state to new participant:', err);
            }
          }, 1000);
          
          // Initiate call to the new participant *after* initializing WebRTC
          if (WebRTCService.isInitialized) {
            console.log(`MiroBoard: Calling newly joined participant ${data.userId}`);
            WebRTCService.callUser(data.userId);
          }
        }
      });

      WebSocketService.onMessage('participant-left', (data) => {
        if (data.userId !== currentUser?.id && allParticipantsRef.current.has(data.userId)) {
          console.log('MiroBoard: Participant left:', data.userId);
          allParticipantsRef.current.delete(data.userId);
          setSnackbar({
            open: true,
            message: `User ${data.userId} left the whiteboard`,
            severity: 'info'
          });
          // Handle WebRTC disconnection for the user
          WebRTCService.handleDisconnect(data.userId);
        }
      });

      // Connect to the WebSocket server (only if not already connected)
      if (!WebSocketService.isConnected()) {
        console.log("MiroBoard: Initiating WebSocket connection...");
        WebSocketService.connect(roomId, currentUser.id);
      } else {
        console.log("MiroBoard: WebSocket already connected.");
        if (!resolved) {
          resolved = true;
          resolve(); // Resolve immediately if already connected
        }
      }
    });
  };

  // Update the loadBoard function to load notes data
  const loadBoard = async () => {
    try {
      // Try to load existing board data
      const boardData = await BoardService.getBoard(roomId);
      if (boardData && boardData.data) {
        console.log('Loaded existing board data:', boardData);
        
        // Check if the data is in the new format with paths and notes
        if (boardData.data.paths) {
          // Set paths from the new format
          setPaths(boardData.data.paths);
          
          // Set notes if available
          if (boardData.data.notes && Array.isArray(boardData.data.notes)) {
            setTextNotes(boardData.data.notes);
          }
        } else if (Array.isArray(boardData.data)) {
          // Handle legacy format (just an array of paths)
          const formattedPaths = boardData.data.map(path => {
            // If the path is already properly formatted with a points property, return it as is
            if (path.points) {
              return path;
            } 
            // If it's just an array of points (older format), convert it
            return {
              points: path,
              color: '#000000',
              strokeWidth: 5,
              tool: 'pen'
            };
          });
          
          setPaths(formattedPaths);
          // Add current state to history
          setHistory([formattedPaths]);
        }
        
        setHistoryIndex(0);
      }
    } catch (error) {
      console.error('Error loading board:', error);
      // If board doesn't exist yet, that's okay - we'll create a new one
      if (error.response && error.response.status !== 404) {
        setSnackbar({
          open: true,
          message: 'Failed to load board data. Starting with a blank board.',
          severity: 'warning'
        });
      }
    }
  };

  // Expose methods to parent via ref
  React.useImperativeHandle(ref, () => ({
    addTextNote
  }));

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isCanvasReady) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply transformations
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // Draw all saved paths
    paths.forEach(path => {
      if (path.points.length < 2) return;

      ctx.beginPath();
      ctx.moveTo(path.points[0].x, path.points[0].y);
      
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }

      if (path.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = path.color;
      }

      ctx.lineWidth = path.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    });

    // Draw current path
    if (currentPath.length > 1) {
      ctx.beginPath();
      ctx.moveTo(currentPath[0].x, currentPath[0].y);
      
      for (let i = 1; i < currentPath.length; i++) {
        ctx.lineTo(currentPath[i].x, currentPath[i].y);
      }

      if (drawingTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
      }

      ctx.lineWidth = drawingTool === 'eraser' ? eraserSize : strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    ctx.restore();
  }, [paths, currentPath, color, strokeWidth, offset, scale, drawingTool, eraserSize, isCanvasReady]);

  const drawFrame = useCallback((time) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current;
      if (deltaTime > 16) { // Cap at ~60fps
        redrawCanvas();
      }
    }
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(drawFrame);
  }, [redrawCanvas]);

  // Main Initialization useEffect
  useEffect(() => {
    if (!currentUser) {
        console.error("MiroBoard: Current user not found on mount.");
        // Handle redirect or error state appropriately
        return;
    }
    console.log("MiroBoard: Initializing with User ID:", currentUser.id, "Room ID:", roomId);
    WebRTCService.setUserId(currentUser.id);
    WebRTCService.setRoomId(roomId); // Ensure room ID is set
    
    allParticipantsRef.current.clear(); // Clear participants on re-init
    setRemoteStreams({}); // Clear remote streams

    const initializeBoard = async () => {
      try {
        console.log("MiroBoard: Loading room details...");
        const roomData = await loadRoomDetails();
        // Extract initial participants if available from roomData (adapt based on actual structure)
        const initialParticipants = roomData?.participants || [];
        initialParticipants.forEach(pId => allParticipantsRef.current.add(pId));
        console.log("MiroBoard: Initial participants:", Array.from(allParticipantsRef.current));

        console.log("MiroBoard: Setting up WebSockets...");
        await setupWebsockets(initialParticipants); // Pass initial participants

        console.log("MiroBoard: Loading board data...");
        await loadBoard();
        
        console.log("MiroBoard: Setting up WebRTC...");
        await setupWebRTC(); // Sets up listeners
        
        console.log("MiroBoard: Initializing WebRTC service (getUserMedia)...");
        await WebRTCService.initialize(); // Get mic access
        
        console.log("MiroBoard: Initiating calls to existing participants...");
        allParticipantsRef.current.forEach(participantId => {
            if (participantId !== currentUser.id) {
                WebRTCService.callUser(participantId);
            }
        });

      } catch (error) {
        setError(error.message || 'Failed to initialize whiteboard');
        setSnackbar({
          open: true,
          message: `Initialization failed: ${error.message}`,
          severity: 'error'
        });
        console.error("MiroBoard: Initialization error:", error);
      }
    };

    initializeBoard();

    // Cleanup function
    return () => {
      console.log("MiroBoard: Cleaning up component...");
      try {
        // Cleanup WebSocket listeners specific to this component
        WebSocketService.onConnectionChange('miroboard', null);
        WebSocketService.removeMessageListener('board-update');
        WebSocketService.removeMessageListener('participant-joined');
        WebSocketService.removeMessageListener('participant-left');
        
        // Cleanup WebRTC listeners specific to this component
        WebRTCService.removeOnTrack('miroboard');
        WebRTCService.removeOnParticipantLeft('miroboard');

        // Fully clean up WebRTC (stops streams, closes connections)
        WebRTCService.cleanup(); 
        
        // Disconnect WebSocket if appropriate (consider if other parts need it)
        // WebSocketService.disconnect(); 
      } catch (error) {
        console.error('MiroBoard: Error during cleanup:', error);
      }
    };
  // Depend on currentUser.id as well, in case it changes (e.g., login/logout)
  }, [roomId, currentUser?.id]); // Ensure effect re-runs if user or room changes

  const loadRoomDetails = async () => {
    try {
      const roomData = await RoomService.getRoomDetails(roomId);
      if (!roomData) {
        throw new Error('Room not found');
      }
      setRoom(roomData);
    } catch (error) {
      setError(error.message || 'Failed to load room details');
      throw error;
    }
  };

  const setupWebRTC = async () => {
    try {
      // Listener for incoming audio tracks
      WebRTCService.setOnTrack('miroboard', (userId, stream) => {
        console.log(`MiroBoard: Received track from user ${userId}`);
        setRemoteStreams(prev => {
          // Prevent adding duplicate streams for the same user
          if (prev[userId] && prev[userId].id === stream.id) {
            return prev;
          }
          console.log(`MiroBoard: Adding remote stream for user ${userId}`);
          return { ...prev, [userId]: stream };
        });
      });

      // Listener for participants leaving (handled by WebRTCService now)
      WebRTCService.setOnParticipantLeft('miroboard', (userId) => {
        console.log(`MiroBoard: Participant ${userId} left WebRTC connection`);
        setRemoteStreams(prev => {
          const { [userId]: _, ...rest } = prev; // Remove stream for the user
          return rest;
        });
      });
      
      console.log("MiroBoard: WebRTC listeners set up.");
      
    } catch (error) {
      setError('Failed to initialize WebRTC listeners');
      console.error("MiroBoard: Error setting up WebRTC listeners:", error);
      throw error;
    }
  };

  const initializeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to match container dimensions
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    // Set initial context properties
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = color;

    setIsCanvasReady(true);
  }, [strokeWidth, color]);

  useEffect(() => {
    initializeCanvas();

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Get the current container dimensions
      const container = canvas.parentElement;
      
      // Store the current scale to maintain zoom level
      const currentScaleX = canvas.width ? canvas.width / container.clientWidth : 1;
      const currentScaleY = canvas.height ? canvas.height / container.clientHeight : 1;
      
      // Update canvas dimensions
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      
      // Restore context properties after resize
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeWidth;
        ctx.strokeStyle = color;
      }
      
      // Redraw the canvas with the new dimensions
      redrawCanvas();
    };

    // Initial resize and event listener
    handleResize();
    window.addEventListener('resize', handleResize);
    
    return () => window.removeEventListener('resize', handleResize);
  }, [initializeCanvas, redrawCanvas, strokeWidth, color]);

  useEffect(() => {
    if (isCanvasReady) {
      requestRef.current = requestAnimationFrame(drawFrame);
      return () => {
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
        }
      };
    }
  }, [drawFrame, isCanvasReady]);

  // Fix the handleMouseMove function
  const handleMouseMove = (e) => {
    if (!isCanvasReady) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    if (isPanning) {
      // Handle panning mode - update offset based on mouse movement
      const dx = e.clientX - lastPosition.x;
      const dy = e.clientY - lastPosition.y;
      setOffset(prev => ({
        x: prev.x + dx,
        y: prev.y + dy
      }));
      setLastPosition({ x: e.clientX, y: e.clientY });
    } else if (isDrawing) {
      // Handle drawing mode - add points to the current path
      const x = (e.clientX - rect.left - offset.x) / scale;
      const y = (e.clientY - rect.top - offset.y) / scale;
      
      setCurrentPath(prev => [...prev, { x, y }]);
      
      // Call redrawCanvas to update the visual
      redrawCanvas();
    }
  };

  const handleTouchStart = useCallback((e) => {
    e.preventDefault(); // Prevent scrolling
    if (!isCanvasReady) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = (touch.clientX - rect.left - offset.x) / scale;
    const y = (touch.clientY - rect.top - offset.y) / scale;
    
    if (mode === 'pan') {
      setIsPanning(true);
      setLastPosition({ x: touch.clientX, y: touch.clientY });
    } else {
      setIsDrawing(true);
      setCurrentPath([{ x, y }]);
    }
  }, [isCanvasReady, mode, offset.x, offset.y, scale]);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault(); // Prevent scrolling
    if (!isCanvasReady || (!isDrawing && !isPanning)) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    
    if (isPanning) {
      const dx = touch.clientX - lastPosition.x;
      const dy = touch.clientY - lastPosition.y;
      setOffset(prev => ({
        x: prev.x + dx,
        y: prev.y + dy
      }));
      setLastPosition({ x: touch.clientX, y: touch.clientY });
    } else {
      const x = (touch.clientX - rect.left - offset.x) / scale;
      const y = (touch.clientY - rect.top - offset.y) / scale;
      
      setCurrentPath(prev => [...prev, { x, y }]);
      redrawCanvas();
    }
  }, [isCanvasReady, isDrawing, isPanning, lastPosition.x, lastPosition.y, offset.x, offset.y, scale, redrawCanvas]);

  const handleTouchEnd = useCallback((e) => {
    e.preventDefault(); // Prevent default behavior
    handleMouseUp(); // Reuse mouse up handler logic
  }, [handleMouseUp]);

  // Add enhanced touch event handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Add non-passive touch event listeners to properly prevent default
    const handleTouchStartPassive = (e) => handleTouchStart(e);
    const handleTouchMovePassive = (e) => handleTouchMove(e);
    const handleTouchEndPassive = (e) => handleTouchEnd(e);
    
    canvas.addEventListener('touchstart', handleTouchStartPassive, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMovePassive, { passive: false });
    canvas.addEventListener('touchend', handleTouchEndPassive, { passive: false });
    
    return () => {
      canvas.removeEventListener('touchstart', handleTouchStartPassive);
      canvas.removeEventListener('touchmove', handleTouchMovePassive);
      canvas.removeEventListener('touchend', handleTouchEndPassive);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, isCanvasReady]);

  const handleUndo = () => {
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setPaths(history[newIndex]);
      
      // Broadcast the update to other users
      if (wsConnected && !localUpdateInProgress && currentUser) {
        WebSocketService.sendBoardUpdate(history[newIndex], currentUser.id, roomId);
      }
    }
  };

  const handleRedo = () => {
      if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setPaths(history[newIndex]);
      
      // Broadcast the update to other users
      if (wsConnected && !localUpdateInProgress && currentUser) {
        WebSocketService.sendBoardUpdate(history[newIndex], currentUser.id, roomId);
      }
    }
  };

  const handleZoom = (delta) => {
    setScale(prev => Math.max(0.1, Math.min(5, prev + delta)));
  };

  // Add handleWheel function to handle mouse wheel events for zooming
  const handleWheel = (e) => {
    e.preventDefault();
    // Calculate zoom delta based on scroll direction
    const delta = -e.deltaY * 0.001; // Adjust sensitivity as needed
    
    // Apply zoom centered on mouse position
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    // Calculate mouse position in canvas coordinates
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Calculate point before zoom in original canvas coordinates
    const pointXBeforeZoom = (mouseX - offset.x) / scale;
    const pointYBeforeZoom = (mouseY - offset.y) / scale;
    
    // Apply the zoom
    const newScale = Math.max(0.1, Math.min(5, scale + delta));
    
    // Calculate the new offset to keep the point under mouse
    const newOffsetX = mouseX - pointXBeforeZoom * newScale;
    const newOffsetY = mouseY - pointYBeforeZoom * newScale;
    
    setScale(newScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  };

  const handleToolSelect = (tool) => {
    setDrawingTool(tool);
    setMode('draw');
    setShowEraserSize(tool === 'eraser');
  };

  const handleColorSelect = (newColor) => {
    setColor(newColor);
  };

  const handleStrokeWidthChange = (event, newValue) => {
    setStrokeWidth(newValue);
  };

  const handleEraserSizeChange = (event, newValue) => {
    setEraserSize(newValue);
  };

  // Voice bar actions - Updated
  const handleToggleMute = () => {
    const newState = !isMuted;
    WebRTCService.toggleAudio(!newState); // Enable audio if unmuting
    setIsMuted(newState);
    console.log(`Toggled Mute: ${newState}`);
  };
  
  // Deafen might mean muting remote audio - complex, implement later if needed
  const handleToggleDeafen = () => setIsDeafened((d) => !d);

  // Connection status indicator component
  const ConnectionStatus = () => (
    <Box
      sx={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <Box
        sx={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          backgroundColor: wsConnected ? 'success.main' : 'error.main',
        }}
      />
      <Typography variant="caption">
        {wsConnected ? 'Connected' : 'Disconnected'}
      </Typography>
    </Box>
  );

  // Add the handleMouseDown function back
  const handleMouseDown = (e) => {
    // Clear note selection when clicking on canvas
    setSelectedNoteId(null);
    
    if (!isCanvasReady) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    
    if (mode === 'pan') {
      setIsPanning(true);
      setLastPosition({ x: e.clientX, y: e.clientY });
    } else {
      setIsDrawing(true);
      setCurrentPath([{ x, y }]);
    }
  };

  // Add a handleNoteClick function to handle note selection
  const handleNoteClick = (e, noteId) => {
    e.stopPropagation();
    setSelectedNoteId(noteId);
    
    // Don't initiate drag if we're editing
    if (isEditingNote && activeEditedNote === noteId) return;
    
    // Get the note
    const note = textNotes.find(n => n.id === noteId);
    if (!note) return;
  };

  // Add functions for dragging notes
  const handleNoteDragStart = (e, noteId) => {
    e.stopPropagation();
    
    // Set as selected
    setSelectedNoteId(noteId);
    
    // Get the note
    const note = textNotes.find(n => n.id === noteId);
    if (!note) return;
    
    // Start dragging
    setIsDraggingNote(true);
    setActiveDraggedNote({
      id: noteId,
      startX: e.clientX,
      startY: e.clientY,
      originalX: note.x,
      originalY: note.y
    });
  };

  const handleNoteDragMove = (e) => {
    if (!isDraggingNote || !activeDraggedNote) return;
    
    const deltaX = (e.clientX - activeDraggedNote.startX) / scale;
    const deltaY = (e.clientY - activeDraggedNote.startY) / scale;
    
    // Update note position
    setTextNotes(notes => notes.map(note => 
      note.id === activeDraggedNote.id 
        ? { 
            ...note, 
            x: activeDraggedNote.originalX + deltaX, 
            y: activeDraggedNote.originalY + deltaY 
          } 
        : note
    ));
  };

  const handleNoteDragEnd = () => {
    if (isDraggingNote && activeDraggedNote) {
      // Broadcast the updated note positions
      const updatedNotes = [...textNotes];
      sendBoardUpdateWithNotes([...paths], updatedNotes);
      
      setIsDraggingNote(false);
      setActiveDraggedNote(null);
    }
  };

  // Add functions for resizing notes
  const handleNoteResizeStart = (e, noteId, position) => {
    e.stopPropagation();
    
    const note = textNotes.find(n => n.id === noteId);
    if (!note) return;
    
    setIsResizingNote(true);
    setActiveResizedNote({
      id: noteId,
      startX: e.clientX,
      startY: e.clientY,
      originalWidth: note.width || 250,
      originalHeight: note.height || 150,
      originalX: note.x,
      originalY: note.y,
      position // Store which handle was grabbed
    });
  };

  const handleNoteResizeMove = (e) => {
    if (!isResizingNote || !activeResizedNote) return;
    
    const deltaX = (e.clientX - activeResizedNote.startX) / scale;
    const deltaY = (e.clientY - activeResizedNote.startY) / scale;
    
    // Get the note being resized for reference
    const note = textNotes.find(n => n.id === activeResizedNote.id);
    if (!note) return;
    
    let newWidth = activeResizedNote.originalWidth;
    let newHeight = activeResizedNote.originalHeight;
    let newX = activeResizedNote.originalX;
    let newY = activeResizedNote.originalY;
    
    // Handle different resize positions
    const pos = activeResizedNote.position;
    
    // Handle horizontal resizing
    if (pos === 'left' || pos === 'top-left' || pos === 'bottom-left') {
      newWidth = Math.max(150, activeResizedNote.originalWidth - deltaX);
      newX = activeResizedNote.originalX + deltaX;
    } else if (pos === 'right' || pos === 'top-right' || pos === 'bottom-right') {
      newWidth = Math.max(150, activeResizedNote.originalWidth + deltaX);
    }
    
    // Handle vertical resizing
    if (pos === 'top' || pos === 'top-left' || pos === 'top-right') {
      newHeight = Math.max(100, activeResizedNote.originalHeight - deltaY);
      newY = activeResizedNote.originalY + deltaY;
    } else if (pos === 'bottom' || pos === 'bottom-left' || pos === 'bottom-right') {
      newHeight = Math.max(100, activeResizedNote.originalHeight + deltaY);
    }
    
    // Special cases: middle handles
    if (pos === 'top' || pos === 'bottom') {
      // Only change height and y
      newWidth = activeResizedNote.originalWidth;
    }
    if (pos === 'left' || pos === 'right') {
      // Only change width and x
      newHeight = activeResizedNote.originalHeight;
    }
    
    // Update the note dimensions and position
    setTextNotes(notes => notes.map(note => 
      note.id === activeResizedNote.id 
        ? { 
            ...note, 
            width: newWidth,
            height: newHeight,
            x: newX,
            y: newY
          } 
        : note
    ));
  };

  const handleNoteResizeEnd = () => {
    if (isResizingNote && activeResizedNote) {
      // Broadcast the updated note dimensions
      const updatedNotes = [...textNotes];
      sendBoardUpdateWithNotes([...paths], updatedNotes);
      
      setIsResizingNote(false);
      setActiveResizedNote(null);
    }
  };

  // Update useEffect to include document-level event listeners for dragging and resizing
  useEffect(() => {
    // Add document-level event listeners for note dragging and resizing
    document.addEventListener('mousemove', handleNoteDragMove);
    document.addEventListener('mouseup', handleNoteDragEnd);
    document.addEventListener('mousemove', handleNoteResizeMove);
    document.addEventListener('mouseup', handleNoteResizeEnd);

    // Remove event listeners on cleanup
    return () => {
      document.removeEventListener('mousemove', handleNoteDragMove);
      document.removeEventListener('mouseup', handleNoteDragEnd);
      document.removeEventListener('mousemove', handleNoteResizeMove);
      document.removeEventListener('mouseup', handleNoteResizeEnd);
    };
  }, [
    textNotes,
    isDraggingNote,
    activeDraggedNote,
    isResizingNote,
    activeResizedNote,
    scale
  ]);

  if (!currentUser) {
      return (
          <Box sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h6" color="error">Authenticating...</Typography>
              <CircularProgress sx={{ mt: 2 }} />
          </Box>
      );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  if (!room) {
    return (
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Loading whiteboard...
        </Typography>
      </Box>
    );
  }

  return (
    <Box 
      sx={{ 
        width: '100%', 
        height: '100vh', 
        position: 'relative', 
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header */}
      <AppBar position="fixed" color="default" elevation={1} sx={{ zIndex: 1200 }}>
        <MuiToolbar sx={{ justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Whiteboard Room: {roomId}
          </Typography>
          <Box>
            {/* Add any top-right controls here */}
          </Box>
        </MuiToolbar>
      </AppBar>

      {/* Toolbar */}
      <VerticalToolbar>
        <Tooltip title="Pan Tool" placement="right"><span><IconButton onClick={() => { setMode('pan'); setShowEraserSize(false); }} color={mode === 'pan' ? 'primary' : 'default'}><PanToolIcon /></IconButton></span></Tooltip>
        <Tooltip title="Draw Tool" placement="right"><span><IconButton onClick={() => handleToolSelect('pen')} color={mode === 'draw' && drawingTool !== 'eraser' ? 'primary' : 'default'}><CreateIcon /></IconButton></span></Tooltip>
        <Tooltip title="Eraser" placement="right"><span><IconButton onClick={() => handleToolSelect('eraser')} color={drawingTool === 'eraser' ? 'primary' : 'default'}><HighlightOffIcon /></IconButton></span></Tooltip>
        <ColorPicker>
          {colors.map((c) => (
            <ColorButton
              key={c}
              color={c}
              selected={color === c}
              onClick={() => setColor(c)}
            />
          ))}
        </ColorPicker>
        {showEraserSize && (
            <Tooltip title="Eraser Size" placement="right">
              <span>
                <Slider
                  orientation="vertical"
                  value={eraserSize}
                  min={5}
                  max={50} 
                  onChange={handleEraserSizeChange}
                  sx={{ height: 100 }}
                />
              </span>
            </Tooltip>
        )}
        {!showEraserSize && drawingTool !== 'eraser' && (
            <Tooltip title="Stroke Width" placement="right">
              <span>
                <Slider
                  orientation="vertical"
                  value={strokeWidth}
                  min={1}
                  max={20}
                  onChange={handleStrokeWidthChange}
                  sx={{ height: 100 }}
                />
              </span>
            </Tooltip>
        )}
        <Tooltip title="Undo" placement="right"><span><IconButton onClick={handleUndo} color="default"><UndoIcon /></IconButton></span></Tooltip>
        <Tooltip title="Redo" placement="right"><span><IconButton onClick={handleRedo} color="default"><RedoIcon /></IconButton></span></Tooltip>
        <Tooltip title="Zoom In" placement="right"><span><IconButton onClick={() => handleZoom(0.1)} color="default"><ZoomInIcon /></IconButton></span></Tooltip>
        <Tooltip title="Zoom Out" placement="right"><span><IconButton onClick={() => handleZoom(-0.1)} color="default"><ZoomOutIcon /></IconButton></span></Tooltip>
        <Tooltip title="Clear Canvas" placement="right"><span><IconButton onClick={handleClear} color="default"><DeleteIcon /></IconButton></span></Tooltip>
        <Tooltip title="Save Board" placement="right"><span><IconButton onClick={handleSave} color="default"><SaveIcon /></IconButton></span></Tooltip>
        <Tooltip title="PDF Summarizer" placement="right"><span><IconButton onClick={() => setShowPDFModal(true)} color="default"><PictureAsPdfIcon /></IconButton></span></Tooltip>
      </VerticalToolbar>

      {/* Canvas with grid background */}
      <CanvasContainer>
        <GridCanvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />
        
        {/* Render text notes */}
        {textNotes.map(note => {
          // Check if this note is selected or hovered
          const isSelected = selectedNoteId === note.id;
          const isHovered = hoveredNoteId === note.id;
          const showHandles = isSelected || isHovered || (isResizingNote && activeResizedNote?.id === note.id);
          
          return (
            <TextNoteContainer 
              key={note.id}
              style={{
                left: `${offset.x + note.x * scale}px`,
                top: `${offset.y + note.y * scale}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                opacity: isDraggingNote && activeDraggedNote?.id === note.id ? 0.7 : 1,
                width: `${note.width || 250}px`,
                height: `${note.height || 150}px`,
                position: 'absolute',
                border: isSelected ? `2px solid ${theme.palette.primary.main}` : 'none'
              }}
              onClick={(e) => handleNoteClick(e, note.id)}
              onMouseEnter={() => setHoveredNoteId(note.id)}
              onMouseLeave={() => setHoveredNoteId(null)}
            >
              <TextNoteHeader>
                <Typography variant="caption" color="textSecondary">
                  {note.source === 'pdf-summary' ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <SummarizeIcon fontSize="small" />
                      PDF Summary
                    </Box>
                  ) : 'Note'}
                </Typography>
                <Box>
                  <Tooltip title="Edit note">
                    <IconButton 
                      size="small" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsEditingNote(true);
                        setActiveEditedNote(note.id);
                      }}
                    >
                      <CreateIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <IconButton 
                    size="small" 
                    onClick={(e) => {
                      e.stopPropagation();
                      const updatedNotes = textNotes.filter(n => n.id !== note.id);
                      setTextNotes(updatedNotes);
                      sendBoardUpdateWithNotes([...paths], updatedNotes);
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              </TextNoteHeader>
              
              {isEditingNote && activeEditedNote === note.id ? (
                <EditableTextArea
                  value={note.text}
                  onChange={(e) => {
                    const newText = e.target.value;
                    setTextNotes(notes => notes.map(n => 
                      n.id === note.id ? { ...n, text: newText } : n
                    ));
                  }}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                  style={{
                    height: `${(note.height || 150) - 50}px`
                  }}
                />
              ) : (
                <Typography 
                  variant="body2" 
                  sx={{ 
                    overflowY: 'auto', 
                    maxHeight: `${(note.height || 150) - 50}px`,
                    wordBreak: 'break-word'
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setIsEditingNote(true);
                    setActiveEditedNote(note.id);
                  }}
                >
                  {note.text}
                </Typography>
              )}
              
              {/* Simplified resize handles that don't depend on external functions */}
              {showHandles && (
                <>
                  {/* Top-left handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -4,
                      left: -4,
                      width: 8,
                      height: 8,
                      backgroundColor: 'primary.main',
                      borderRadius: '50%',
                      cursor: 'nwse-resize',
                      zIndex: 15
                    }}
                  />
                  {/* Top handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -4,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 8,
                      height: 8,
                      backgroundColor: 'primary.main',
                      borderRadius: '50%',
                      cursor: 'ns-resize',
                      zIndex: 15
                    }}
                  />
                  {/* Top-right handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      width: 8,
                      height: 8,
                      backgroundColor: 'primary.main',
                      borderRadius: '50%',
                      cursor: 'nesw-resize',
                      zIndex: 15
                    }}
                  />
                  {/* Right handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      right: -4,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 8,
                      height: 8,
                      backgroundColor: 'primary.main',
                      borderRadius: '50%',
                      cursor: 'ew-resize',
                      zIndex: 15
                    }}
                  />
                  {/* Bottom-right handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: -4,
                      right: -4,
                      width: 8,
                      height: 8,
                      backgroundColor: 'primary.main',
                      borderRadius: '50%',
                      cursor: 'nwse-resize',
                      zIndex: 15
                    }}
                  />
                </>
              )}
              
              {/* Visual feedback during resize */}
              {isResizingNote && activeResizedNote?.id === note.id && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    border: 2,
                    borderStyle: 'dotted',
                    borderColor: 'primary.main',
                    pointerEvents: 'none',
                    zIndex: 20
                  }}
                />
              )}
            </TextNoteContainer>
          );
        })}
      </CanvasContainer>

      {/* PDF Summarizer Modal */}
      <PDFModal open={showPDFModal} onClose={() => setShowPDFModal(false)}>
        <Box sx={{ outline: 'none' }}>
          <PDFSummarizer />
        </Box>
      </PDFModal>

      {/* Render Remote Audio Streams (Hidden) */}
      <Box sx={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
        {Object.entries(remoteStreams).map(([userId, stream]) => (
          <RemoteAudio key={userId} userId={userId} stream={stream} />
        ))}
      </Box>
      
      {/* Voice options bar at the bottom */}
      <VoiceBar>
        <Tooltip title={isMuted ? 'Unmute' : 'Mute'}>
          <IconButton onClick={handleToggleMute} color={isMuted ? 'error' : 'primary'} disabled={!WebRTCService.isInitialized}>
            {isMuted ? <MicOffIcon /> : <MicIcon />}
          </IconButton>
        </Tooltip>
      </VoiceBar>

      {/* Connection status indicator */}
      <ConnectionStatus />
    </Box>
  );
});

export default MiroBoard;