import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Alert
} from '@mui/material';
import axios from 'axios';

const Signup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const { confirmPassword, ...signupData } = formData;
      const response = await axios.post('/api/auth/signup', signupData);
      localStorage.setItem('token', response.data.token);
      navigate('/rooms');
    } catch (error) {
      if (error.response) {
        switch (error.response.status) {
          case 400:
            if (error.response.data.message.includes('email')) {
              setError('Invalid email format');
            } else if (error.response.data.message.includes('password')) {
              setError('Password must be at least 6 characters long');
            } else if (error.response.data.message.includes('required')) {
              setError('All fields are required');
            } else {
              setError(error.response.data.message || 'Invalid input data');
            }
            break;
          case 409:
            setError('Email or username already exists');
            break;
          case 500:
            setError('Server error. Please try again later');
            break;
          default:
            setError(error.response.data.message || 'An error occurred. Please try again');
        }
      } else if (error.request) {
        setError('No response from server. Please check your connection');
      } else {
        setError('An error occurred. Please try again');
      }
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Typography variant="h4" component="h1" align="center" gutterBottom>
            Sign Up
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
            label="Username"
            name="username"
            value={formData.username}
                  onChange={handleChange}
            margin="normal"
                  required
          />
                <TextField
                  fullWidth
            label="Email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
            margin="normal"
            required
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
                />
                <TextField
                  fullWidth
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
            margin="normal"
            required
                />
            <Button
              type="submit"
            variant="contained"
            color="primary"
              fullWidth
            sx={{ mt: 3 }}
            >
              Sign Up
            </Button>
        </form>
        </Paper>
    </Container>
  );
};

export default Signup; 