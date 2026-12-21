import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Typography,
    Box,
    Grid,
    Card,
    CardContent,
    CardActions,
    Button,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Snackbar,
    Alert
} from '@mui/material';
import {
    Delete as DeleteIcon,
    Edit as EditIcon,
    Share as ShareIcon,
    ContentCopy as CopyIcon
} from '@mui/icons-material';
import BoardService from '../services/BoardService';
import LocalAuth from '../utils/api';

const Drive = () => {
    const navigate = useNavigate();
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [deleteDialog, setDeleteDialog] = useState({ open: false, boardId: null });

    useEffect(() => {
        if (!LocalAuth.isAuthenticated()) {
            navigate('/login');
            return;
        }
        fetchBoards();
    }, [navigate]);

    const fetchBoards = async () => {
        try {
            const userBoards = await BoardService.getUserBoards();
            setBoards(userBoards);
        } catch (error) {
            setError('Failed to load boards');
            setSnackbar({
                open: true,
                message: 'Failed to load boards',
                severity: 'error'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleOpenBoard = (roomId) => {
        navigate(`/board/${roomId}`);
    };

    const handleDeleteBoard = async () => {
        try {
            await BoardService.deleteBoard(deleteDialog.boardId);
            setBoards(boards.filter(board => board.roomId !== deleteDialog.boardId));
            setSnackbar({
                open: true,
                message: 'Board deleted successfully',
                severity: 'success'
            });
        } catch (error) {
            setSnackbar({
                open: true,
                message: 'Failed to delete board',
                severity: 'error'
            });
        }
        setDeleteDialog({ open: false, boardId: null });
    };

    const handleShareBoard = (roomId) => {
        const shareUrl = `${window.location.origin}/board/${roomId}`;
        navigator.clipboard.writeText(shareUrl);
        setSnackbar({
            open: true,
            message: 'Board URL copied to clipboard!',
            severity: 'success'
        });
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h3" component="h1" gutterBottom>
                    My Boards
                </Typography>
                <Typography variant="subtitle1" color="text.secondary">
                    Access and manage your saved whiteboards
                </Typography>
            </Box>

            {loading ? (
                <Typography>Loading...</Typography>
            ) : error ? (
                <Alert severity="error">{error}</Alert>
            ) : (
                <Grid container spacing={3}>
                    {boards.map((board) => (
                        <Grid item xs={12} sm={6} md={4} key={board.roomId}>
                            <Card>
                                <CardContent>
                                    <Typography variant="h6" gutterBottom>
                                        {board.name || 'Untitled Board'}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Created: {new Date(board.createdAt).toLocaleDateString()}
                                    </Typography>
                                </CardContent>
                                <CardActions>
                                    <Button
                                        size="small"
                                        onClick={() => handleOpenBoard(board.roomId)}
                                    >
                                        Open
                                    </Button>
                                    <IconButton
                                        size="small"
                                        onClick={() => handleShareBoard(board.roomId)}
                                    >
                                        <ShareIcon />
                                    </IconButton>
                                    <IconButton
                                        size="small"
                                        onClick={() => setDeleteDialog({ open: true, boardId: board.roomId })}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </CardActions>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}

            <Dialog
                open={deleteDialog.open}
                onClose={() => setDeleteDialog({ open: false, boardId: null })}
            >
                <DialogTitle>Delete Board</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete this board? This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog({ open: false, boardId: null })}>
                        Cancel
                    </Button>
                    <Button onClick={handleDeleteBoard} color="error">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={3000}
                onClose={handleCloseSnackbar}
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

export default Drive; 