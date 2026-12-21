import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Grid,
  TextField,
  Switch,
  FormControlLabel,
  Alert,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RoomService from '../../services/RoomService';

function RoomManagement() {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const [isCreating, setIsCreating] = useState(!roomId);
  const [roomSettings, setRoomSettings] = useState({
    name: '',
    maxParticipants: 10,
    isPrivate: false,
    password: '',
    permissions: {
      drawing: true,
      voice: true,
      screenShare: true
    }
  });
  const [joinRoomData, setJoinRoomData] = useState({
    roomId: roomId || '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [publicRooms, setPublicRooms] = useState([]);
  const [myRooms, setMyRooms] = useState([]);

  useEffect(() => {
    if (!roomId) {
      loadRooms();
    } else {
      loadRoomDetails();
    }
  }, [roomId]);

  const loadRooms = async () => {
    try {
      const [publicRoomsData, myRoomsData] = await Promise.all([
        RoomService.getPublicRooms(),
        RoomService.getMyRooms()
      ]);
      setPublicRooms(publicRoomsData);
      setMyRooms(myRoomsData);
    } catch (error) {
      setError(error.message);
    }
  };

  const loadRoomDetails = async () => {
    try {
      const room = await RoomService.getRoomDetails(roomId);
      setRoomSettings(room);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleCreateRoom = async () => {
    try {
      const room = await RoomService.createRoom(roomSettings);
      setSuccess('Room created successfully!');
      navigate(`/board/${room._id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleJoinRoom = async () => {
    try {
      const room = await RoomService.joinRoom(joinRoomData.roomId, joinRoomData.password);
      setSuccess('Joined room successfully!');
      navigate(`/board/${room._id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  const copyInviteLink = (roomId) => {
    const inviteLink = `${window.location.origin}/join-room/${roomId}`;
    navigator.clipboard.writeText(inviteLink);
    setSuccess('Invite link copied to clipboard!');
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper elevation={3} sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Button
            variant={isCreating ? 'contained' : 'outlined'}
            onClick={() => setIsCreating(true)}
          >
            Create Room
          </Button>
          <Button
            variant={!isCreating ? 'contained' : 'outlined'}
            onClick={() => setIsCreating(false)}
          >
            Join Room
          </Button>
        </Box>

        {isCreating ? (
          <Box>
            <Typography variant="h5" gutterBottom>
              Create New Room
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Room Name"
                  fullWidth
                  value={roomSettings.name}
                  onChange={(e) => setRoomSettings({ ...roomSettings, name: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Max Participants"
                  type="number"
                  fullWidth
                  value={roomSettings.maxParticipants}
                  onChange={(e) => setRoomSettings({ ...roomSettings, maxParticipants: parseInt(e.target.value) })}
                  inputProps={{ min: 2 }}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={roomSettings.isPrivate}
                      onChange={(e) => setRoomSettings({ ...roomSettings, isPrivate: e.target.checked })}
                    />
                  }
                  label="Private Room"
                />
              </Grid>
              {roomSettings.isPrivate && (
                <Grid item xs={12}>
                  <TextField
                    label="Password"
                    type="password"
                    fullWidth
                    value={roomSettings.password}
                    onChange={(e) => setRoomSettings({ ...roomSettings, password: e.target.value })}
                  />
                </Grid>
              )}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Permissions
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={roomSettings.permissions.drawing}
                      onChange={(e) => setRoomSettings({
                        ...roomSettings,
                        permissions: { ...roomSettings.permissions, drawing: e.target.checked }
                      })}
                    />
                  }
                  label="Allow Drawing"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={roomSettings.permissions.voice}
                      onChange={(e) => setRoomSettings({
                        ...roomSettings,
                        permissions: { ...roomSettings.permissions, voice: e.target.checked }
                      })}
                    />
                  }
                  label="Allow Voice Chat"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={roomSettings.permissions.screenShare}
                      onChange={(e) => setRoomSettings({
                        ...roomSettings,
                        permissions: { ...roomSettings.permissions, screenShare: e.target.checked }
                      })}
                    />
                  }
                  label="Allow Screen Sharing"
                />
              </Grid>
              <Grid item xs={12}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  onClick={handleCreateRoom}
                  disabled={!roomSettings.name}
                >
                  Create Room
                </Button>
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box>
            <Typography variant="h5" gutterBottom>
              Join Room
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Room ID"
                  fullWidth
                  value={joinRoomData.roomId}
                  onChange={(e) => setJoinRoomData({ ...joinRoomData, roomId: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Password (if private)"
                  type="password"
                  fullWidth
                  value={joinRoomData.password}
                  onChange={(e) => setJoinRoomData({ ...joinRoomData, password: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  onClick={handleJoinRoom}
                  disabled={!joinRoomData.roomId}
                >
                  Join Room
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}
      </Paper>

      {!roomId && (
        <>
          <Paper elevation={3} sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              My Rooms
            </Typography>
            <List>
              {myRooms.map((room) => (
                <React.Fragment key={room._id}>
                  <ListItem>
                    <ListItemText
                      primary={room.name}
                      secondary={`Created by: ${room.createdBy.firstName} ${room.createdBy.lastName}`}
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => copyInviteLink(room._id)}
                        title="Copy invite link"
                      >
                        <ContentCopyIcon />
                      </IconButton>
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={() => navigate(`/board/${room._id}`)}
                        sx={{ ml: 2 }}
                      >
                        Join
                      </Button>
                    </ListItemSecondaryAction>
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </Paper>

          <Paper elevation={3} sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Public Rooms
            </Typography>
            <List>
              {publicRooms.map((room) => (
                <React.Fragment key={room._id}>
                  <ListItem>
                    <ListItemText
                      primary={room.name}
                      secondary={`Created by: ${room.createdBy.firstName} ${room.createdBy.lastName}`}
                    />
                    <ListItemSecondaryAction>
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={() => navigate(`/board/${room._id}`)}
                      >
                        Join
                      </Button>
                    </ListItemSecondaryAction>
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </>
      )}
    </Container>
  );
}

export default RoomManagement; 