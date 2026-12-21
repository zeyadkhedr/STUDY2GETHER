import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Grid
} from '@mui/material';

const LandingPage = () => {
  const navigate = useNavigate();

  const handleGuestAccess = () => {
    // Generate a simple guest ID
    const guestId = `guest_${Date.now()}`;
    // Store guest ID in localStorage
    localStorage.setItem('guestId', guestId);
    // Navigate directly to rooms page
    navigate('/rooms');
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Typography variant="h3" component="h1" align="center" gutterBottom>
          Welcome to Collaborative Whiteboard
        </Typography>
        <Typography variant="h6" align="center" color="text.secondary" paragraph>
          Create, collaborate, and share ideas in real-time
        </Typography>
      </Box>

      <Grid container spacing={4} justifyContent="center">
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h5" gutterBottom>
              Sign In
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Access your existing account
            </Typography>
            <Button
              variant="contained"
              color="primary"
              fullWidth
              onClick={() => navigate('/login')}
            >
              Sign In
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h5" gutterBottom>
              Sign Up
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Create a new account
            </Typography>
            <Button
              variant="contained"
              color="primary"
              fullWidth
              onClick={() => navigate('/signup')}
            >
              Sign Up
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h5" gutterBottom>
              Join as Guest
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Try without an account
            </Typography>
            <Button
              variant="outlined"
              color="primary"
              fullWidth
              onClick={handleGuestAccess}
            >
              Join as Guest
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default LandingPage; 