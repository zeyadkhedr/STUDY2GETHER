import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Typography,
    TextField,
    Button,
    Box,
    Grid,
    Card,
    CardContent,
    CardActions,
    Paper,
    InputAdornment,
    IconButton,
    Divider,
    Chip,
    Snackbar,
    Alert,
    Tooltip,
    CircularProgress
} from '@mui/material';
import {
    Add as AddIcon,
    Search as SearchIcon,
    ContentCopy as CopyIcon,
    Refresh as RefreshIcon,
    Share as ShareIcon,
    Storage as StorageIcon
} from '@mui/icons-material';
import LocalAuth from '../utils/api';
import RoomService from '../services/RoomService';

const Rooms = () => {
    const navigate = useNavigate();
    const [roomId, setRoomId] = useState('');
    const [error, setError] = useState('');
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [recentRooms, setRecentRooms] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [newRoomName, setNewRoomName] = useState('');
    const [isCreatingRoom, setIsCreatingRoom] = useState(false);

    useEffect(() => {
        // Check if user is authenticated
        if (!LocalAuth.isAuthenticated()) {
            console.log('User not authenticated, redirecting to login');
            setSnackbar({
                open: true,
                message: 'Please log in to create or join rooms',
                severity: 'error'
            });
            navigate('/login');
            return;
        }

        // Load user's rooms and public rooms
        const loadRooms = async () => {
            try {
                const myRooms = await RoomService.getMyRooms();
                setRecentRooms(myRooms || []);
            } catch (error) {
                console.error('Error loading rooms:', error);
                if (error.message.includes('session has expired')) {
                    navigate('/login');
                }
            }
        };
        
        loadRooms();
    }, [navigate]);

    const handleCreateRoom = async () => {
        setIsCreatingRoom(true);
        try {
            const currentUser = LocalAuth.getCurrentUser();
            
            if (!currentUser) {
                setSnackbar({
                    open: true,
                    message: 'You must be logged in to create a room',
                    severity: 'error'
                });
                navigate('/login');
                return;
            }
            
            const roomData = {
                name: newRoomName.trim() || 'Untitled Room',
                isPublic: true,
                createdBy: currentUser.id
            };
            
            console.log('Creating room with user:', currentUser);
            
            const newRoom = await RoomService.createRoom(roomData);
            
            setNewRoomName('');
            setSnackbar({
                open: true,
                message: 'Room created successfully!',
                severity: 'success'
            });
            
            // Navigate to the new room
            navigate(`/board/${newRoom.id}`, { replace: true });
        } catch (error) {
            console.error('Error creating room:', error);
            
            // Handle authentication errors
            if (error.message.includes('must be logged in') || 
                error.message.includes('session has expired')) {
                setSnackbar({
                    open: true,
                    message: error.message,
                    severity: 'error'
                });
                navigate('/login');
                return;
            }
            
            setSnackbar({
                open: true,
                message: error.message || 'Failed to create room. Please try again.',
                severity: 'error'
            });
        } finally {
            setIsCreatingRoom(false);
        }
    };

    const handleJoinRoom = async () => {
        if (!roomId) {
            setError('Please enter a room ID');
            setSnackbar({
                open: true,
                message: 'Please enter a room ID',
                severity: 'error'
            });
            return;
        }

        if (!newRoomName.trim()) {
            setSnackbar({
                open: true,
                message: 'Please enter a room name',
                severity: 'error'
            });
            return;
        }

        try {
            const room = await RoomService.getRoomDetails(roomId);
            if (!room) {
                throw new Error('Room not found');
            }
            navigate(`/board/${roomId}`);
        } catch (error) {
            console.error('Error joining room:', error);
            let errorMessage = 'Failed to join room. Please try again.';
            
            if (error.response) {
                switch (error.response.status) {
                    case 401:
                        errorMessage = 'Your session has expired. Please log in again.';
                        navigate('/login');
                        break;
                    case 403:
                        errorMessage = 'You do not have permission to join this room.';
                        break;
                    case 404:
                        errorMessage = 'Room not found. Please check the room ID.';
                        break;
                    case 500:
                        errorMessage = 'Server error. Please try again later.';
                        break;
                    default:
                        errorMessage = error.response.data?.message || errorMessage;
                }
            } else if (error.request) {
                errorMessage = 'Unable to connect to the server. Please check your internet connection.';
            }

            setSnackbar({
                open: true,
                message: errorMessage,
                severity: 'error'
            });
        }
    };

    const handleCopyRoomId = (roomId) => {
        navigator.clipboard.writeText(roomId);
        setSnackbar({
            open: true,
            message: 'Room ID copied to clipboard!',
            severity: 'success'
        });
    };

    const handleShareRoom = (roomId) => {
        const shareUrl = `${window.location.origin}/board/${roomId}`;
        navigator.clipboard.writeText(shareUrl);
        setSnackbar({
            open: true,
            message: 'Room URL copied to clipboard!',
            severity: 'success'
        });
    };

    const handleRefresh = () => {
        // In a real app, this would fetch recent rooms from the server
        setRecentRooms([]);
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Box sx={{ mb: 4, textAlign: 'center' }}>
                <Typography variant="h3" component="h1" gutterBottom>
                    Whiteboard Rooms
                </Typography>
                <Typography variant="subtitle1" color="text.secondary">
                    Create a new room or join an existing one to start collaborating
                </Typography>
                <Button
                    variant="outlined"
                    startIcon={<StorageIcon />}
                    onClick={() => navigate('/drive')}
                    sx={{ mt: 2 }}
                >
                    My Boards
                </Button>
            </Box>

            <Grid container spacing={4}>
                {/* Create Room Card */}
                <Grid item xs={12} md={6}>
                    <Card elevation={3} sx={{ height: '100%' }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <AddIcon color="primary" sx={{ mr: 1 }} />
                                <Typography variant="h5" component="h2">
                                    Create New Room
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Start a new whiteboard session and invite others to collaborate in real-time.
                            </Typography>
                            <TextField
                                fullWidth
                                label="Room Name"
                                value={newRoomName}
                                onChange={(e) => setNewRoomName(e.target.value)}
                                placeholder="Enter a name for your room"
                                error={!!error}
                                helperText={error}
                                disabled={isCreatingRoom}
                                sx={{ mb: 2 }}
                            />
                        </CardContent>
                        <CardActions sx={{ p: 2 }}>
                            <Button
                                variant="contained"
                                color="primary"
                                fullWidth
                                size="large"
                                startIcon={isCreatingRoom ? <CircularProgress size={20} /> : <AddIcon />}
                                onClick={handleCreateRoom}
                                disabled={isCreatingRoom}
                            >
                                {isCreatingRoom ? 'Creating Room...' : 'Create Room'}
                            </Button>
                        </CardActions>
                    </Card>
                </Grid>

                {/* Join Room Card */}
                <Grid item xs={12} md={6}>
                    <Card elevation={3} sx={{ height: '100%' }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <SearchIcon color="primary" sx={{ mr: 1 }} />
                                <Typography variant="h5" component="h2">
                                    Join Room
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Enter a room ID to join an existing whiteboard session.
                            </Typography>
                            <TextField
                                fullWidth
                                label="Room ID"
                                value={roomId}
                                onChange={(e) => setRoomId(e.target.value)}
                                error={!!error}
                                helperText={error}
                                InputProps={{
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                onClick={() => handleCopyRoomId(roomId)}
                                                edge="end"
                                                disabled={!roomId}
                                            >
                                                <CopyIcon />
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </CardContent>
                        <CardActions sx={{ p: 2 }}>
                            <Button
                                variant="contained"
                                color="primary"
                                fullWidth
                                size="large"
                                startIcon={<SearchIcon />}
                                onClick={handleJoinRoom}
                            >
                                Join Room
                            </Button>
                        </CardActions>
                    </Card>
                </Grid>

                {/* Recent Rooms Section */}
                <Grid item xs={12}>
                    <Paper elevation={3} sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6" component="h3">
                                Recent Rooms
                            </Typography>
                            <IconButton onClick={handleRefresh} size="small">
                                <RefreshIcon />
                            </IconButton>
                        </Box>
                        <Divider sx={{ mb: 2 }} />
                        {recentRooms.length > 0 ? (
                            <Grid container spacing={2}>
                                {recentRooms.map((room) => (
                                    <Grid item xs={12} sm={6} md={4} key={room.id}>
                                        <Card variant="outlined">
                                            <CardContent>
                                                <Typography variant="subtitle1" gutterBottom>
                                                    {room.name || 'Untitled Room'}
                                                </Typography>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Chip
                                                        label={room.id}
                                                        size="small"
                                                        onDelete={() => handleCopyRoomId(room.id)}
                                                        deleteIcon={<CopyIcon />}
                                                    />
                                                    <Chip
                                                        label={`${room.participants || 0} participants`}
                                                        size="small"
                                                        color="primary"
                                                        variant="outlined"
                                                    />
                                                </Box>
                                            </CardContent>
                                            <CardActions>
                                                <Button
                                                    size="small"
                                                    onClick={() => navigate(`/board/${room.id}`)}
                                                >
                                                    Join
                                                </Button>
                                            </CardActions>
                                        </Card>
                                    </Grid>
                                ))}
                            </Grid>
                        ) : (
                            <Typography variant="body2" color="text.secondary" align="center">
                                No recent rooms found
                            </Typography>
                        )}
                    </Paper>
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                {rooms.map((room) => (
                    <Grid item xs={12} sm={6} md={4} key={room.id}>
                        <Paper
                            elevation={3}
                            sx={{
                                p: 3,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 2
                            }}
                        >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="h6" component="h2">
                                    {room.name}
                                </Typography>
                                <Box>
                                    <Tooltip title="Copy Room ID">
                                        <IconButton
                                            onClick={() => handleCopyRoomId(room.id)}
                                            size="small"
                                        >
                                            <CopyIcon />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Share Room">
                                        <IconButton
                                            onClick={() => handleShareRoom(room.id)}
                                            size="small"
                                        >
                                            <ShareIcon />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                                Created by: {room.createdBy}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Room ID: {room.id}
                            </Typography>
                            <Button
                                variant="contained"
                                onClick={() => navigate(`/board/${room.id}`)}
                                fullWidth
                            >
                                Join Room
                            </Button>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            {/* Snackbar for notifications */}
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
        </Container>
    );
};

export default Rooms; 