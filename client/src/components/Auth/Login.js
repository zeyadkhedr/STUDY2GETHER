import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  Link
} from '@mui/material';
import LocalAuth from '../../utils/api';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Check if already authenticated
  useEffect(() => {
    if (LocalAuth.isAuthenticated()) {
      console.log('User already authenticated, redirecting to rooms');
      navigate('/rooms', { replace: true });
    }
  }, [navigate]);

  const handleChange = (e) => {
    setError(''); // Clear error when user types
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Basic validation
      if (!formData.email || !formData.password) {
        setError('Please fill in all fields');
        setLoading(false);
        return;
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setError('Please enter a valid email address');
        setLoading(false);
        return;
      }

      // Sign in using server authentication
      console.log('Attempting to sign in...');
      const authResult = await LocalAuth.signIn(formData.email, formData.password);
      console.log('Login successful:', authResult);
      
      // Verify we have the user and token
      if (!authResult || !authResult.token || !authResult.user) {
        throw new Error('Failed to authenticate properly');
      }
      
      console.log('Login successful, redirecting to rooms...');
      
      // Use replace: true to prevent going back to login page
      navigate('/rooms', { replace: true });
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setLoading(true);

    try {
      // Sign in as guest using server authentication
      console.log('Attempting guest login...');
      const authResult = await LocalAuth.guestSignIn();
      console.log('Guest login successful:', authResult);
      
      // Verify we have the user and token
      if (!authResult || !authResult.token || !authResult.user) {
        throw new Error('Failed to authenticate properly');
      }
      
      console.log('Guest login successful, redirecting to rooms...');
      
      // Use replace: true to prevent going back to login page
      navigate('/rooms', { replace: true });
    } catch (error) {
      console.error('Guest login error:', error);
      setError(error.message || 'Failed to create guest session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Typography variant="h4" component="h1" align="center" gutterBottom>
          Sign In
        </Typography>
        <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
          Default admin credentials:
          <br />
          Email: admin@whiteboard.com
          <br />
          Password: admin123
        </Typography>
      </Box>

      <Paper elevation={3} sx={{ p: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            required
            disabled={loading}
            error={!!error && error.includes('email')}
          />
          <TextField
            fullWidth
            label="Password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            margin="normal"
            required
            disabled={loading}
            error={!!error && error.includes('password')}
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 3 }}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Sign In'}
          </Button>
        </form>

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Or continue without an account
          </Typography>
          <Button
            variant="outlined"
            color="primary"
            fullWidth
            onClick={handleGuestLogin}
            disabled={loading}
          >
            Join as Guest
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Login; 