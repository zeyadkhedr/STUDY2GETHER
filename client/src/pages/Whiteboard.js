import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Container,
    Typography,
    Box,
    Paper,
    Button,
    IconButton,
    Tooltip,
    Snackbar,
    Alert,
    Grid,
    TextField,
    CircularProgress,
    Badge
} from '@mui/material';
import {
    ContentCopy as CopyIcon,
    Share as ShareIcon,
    ExitToApp as ExitIcon,
    Upload as UploadIcon,
    SignalWifi4Bar as ConnectedIcon,
    SignalWifiOff as DisconnectedIcon
} from '@mui/icons-material';
import WhiteboardLayout from '../components/layout/WhiteboardLayout';
import LocalAuth from '../utils/api';
import RoomService from '../services/RoomService';

const Whiteboard = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [pdfFile, setPdfFile] = useState(null);
    const [summary, setSummary] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [wsConnected, setWsConnected] = useState(false);
    const [participants, setParticipants] = useState([]);
    const currentUser = LocalAuth.getCurrentUser();
    const miroBoardRef = useRef();

    useEffect(() => {
        if (!currentUser) {
            setError('User not authenticated');
            setSnackbar({
                open: true,
                message: 'Please log in to access the whiteboard',
                severity: 'error'
            });
            setTimeout(() => navigate('/login'), 2000);
            return;
        }

        const initialize = async () => {
            try {
                await checkRoomAccess();
            } catch (error) {
                setError(error.message);
                setSnackbar({
                    open: true,
                    message: 'Failed to initialize whiteboard. Please try again.',
                    severity: 'error'
                });
            }
        };

        initialize();
    }, [roomId, navigate, currentUser]);

    const checkRoomAccess = async () => {
        try {
            const room = await RoomService.getRoomDetails(roomId);
            if (!room) {
                throw new Error('Room not found');
            }
            return room;
        } catch (error) {
            setError('Room access error');
            setSnackbar({
                open: true,
                message: 'This room does not exist or you do not have access to it.',
                severity: 'error'
            });
            setTimeout(() => navigate('/rooms'), 3000);
            throw error;
        }
    };

    const handleCopyRoomId = () => {
        try {
            navigator.clipboard.writeText(roomId);
            setSnackbar({
                open: true,
                message: 'Room ID copied to clipboard!',
                severity: 'success'
            });
        } catch (error) {
            setSnackbar({
                open: true,
                message: 'Failed to copy room ID. Please try again.',
                severity: 'error'
            });
        }
    };

    const handleShare = () => {
        try {
            const shareUrl = `${window.location.origin}/board/${roomId}`;
            navigator.clipboard.writeText(shareUrl);
            setSnackbar({
                open: true,
                message: 'Room URL copied to clipboard!',
                severity: 'success'
            });
        } catch (error) {
            setSnackbar({
                open: true,
                message: 'Failed to copy room URL. Please try again.',
                severity: 'error'
            });
        }
    };

    const handleLeave = async () => {
        try {
            await RoomService.leaveRoom(roomId);
            navigate('/rooms');
        } catch (error) {
            setSnackbar({
                open: true,
                message: 'Failed to leave room. Please try again.',
                severity: 'error'
            });
        }
    };

    const handleFileChange = (event) => {
        try {
            const file = event.target.files[0];
            if (!file) {
                setSnackbar({
                    open: true,
                    message: 'No file selected',
                    severity: 'error'
                });
                return;
            }

            if (file.type !== 'application/pdf') {
                setSnackbar({
                    open: true,
                    message: 'Please upload a PDF file only',
                    severity: 'error'
                });
                return;
            }

            if (file.size > 10 * 1024 * 1024) { // 10MB limit
                setSnackbar({
                    open: true,
                    message: 'File size must be less than 10MB',
                    severity: 'error'
                });
                return;
            }

            setPdfFile(file);
            setSnackbar({
                open: true,
                message: 'PDF file uploaded successfully',
                severity: 'success'
            });
        } catch (error) {
            setSnackbar({
                open: true,
                message: 'Failed to process file. Please try again.',
                severity: 'error'
            });
        }
    };

    const handleSummarize = async () => {
        if (!pdfFile) {
            setSnackbar({
                open: true,
                message: 'Please upload a PDF file first',
                severity: 'error'
            });
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', pdfFile);

            const response = await fetch('http://localhost:3002/api/pdf/summarize', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Server returned ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            if (!data.summary) {
                throw new Error('Invalid response from server');
            }

            setSummary(data.summary);
            setSnackbar({
                open: true,
                message: 'PDF summarized successfully!',
                severity: 'success'
            });
        } catch (error) {
            console.error('Error summarizing PDF:', error);
            setSnackbar({
                open: true,
                message: `Error summarizing PDF: ${error.message}`,
                severity: 'error'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDropSummary = (event) => {
        event.preventDefault();
        if (!summary) return;

        const boardElement = miroBoardRef.current?.getBoardElement();
        if (!boardElement || !miroBoardRef.current?.addTextNote) {
            console.error("MiroBoard ref or methods not available");
            setSnackbar({ open: true, message: 'Whiteboard component not ready', severity: 'error' });
            return;
        }

        const rect = boardElement.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        console.log(`Attempting to add note at (${x}, ${y})`);

        miroBoardRef.current.addTextNote(summary, x, y);
        setSummary('');
        setSnackbar({ open: true, message: 'Summary added to whiteboard', severity: 'success' });
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    if (error) {
        return (
            <Container maxWidth="xl" sx={{ py: 4, textAlign: 'center' }}>
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
                <Button variant="contained" onClick={() => navigate('/rooms')}>
                    Return to Rooms
                </Button>
            </Container>
        );
    }

    return (
        <Box sx={{ height: '100vh', width: '100vw', overflow: 'hidden' }}>
            <Box sx={{ 
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                p: 2,
                bgcolor: 'background.paper',
                borderBottom: '1px solid #e0e0e0',
                boxShadow: 1,
                zIndex: 1300,
                height: '64px'
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="h6" component="h1">
                        Whiteboard Room: {roomId}
                    </Typography>
                    {wsConnected ? (
                        <Tooltip title="Connected">
                            <ConnectedIcon color="success" />
                        </Tooltip>
                    ) : (
                        <Tooltip title="Disconnected">
                            <DisconnectedIcon color="error" />
                        </Tooltip>
                    )}
                    <Badge badgeContent={participants.length} color="primary">
                        <Tooltip title="Participants">
                            <Typography variant="body2">Participants</Typography>
                        </Tooltip>
                    </Badge>
                </Box>
                <Box>
                    <Tooltip title="Copy Room ID">
                        <IconButton onClick={handleCopyRoomId} color="primary">
                            <CopyIcon />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Share Room">
                        <IconButton onClick={handleShare} color="primary">
                            <ShareIcon />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Leave Room">
                        <IconButton onClick={handleLeave} color="error">
                            <ExitIcon />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>

            <WhiteboardLayout roomId={roomId} miroBoardRef={miroBoardRef}>
                <Box 
                    onDrop={handleDropSummary}
                    onDragOver={(e) => e.preventDefault()}
                    sx={{ 
                        position: 'absolute', 
                        top: 0, left: 0, right: 0, bottom: 0, 
                        zIndex: 5
                    }}
                >
                </Box>
            </WhiteboardLayout>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={handleCloseSnackbar}
                    severity={snackbar.severity}
                    sx={{ width: '100%' }}
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default Whiteboard; 