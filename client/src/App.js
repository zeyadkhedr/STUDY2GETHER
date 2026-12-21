import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Login from './components/Auth/Login';
import Rooms from './pages/Rooms';
import Whiteboard from './pages/Whiteboard';
import LocalAuth from './utils/api';

// Create a theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

// Debug component to log route changes
const DebugRouter = ({ children }) => {
  const location = useLocation();
  
  useEffect(() => {
    console.log('Route changed to:', location.pathname);
  }, [location]);

  return children;
};

// Protected Route component
const ProtectedRoute = ({ children }) => {
  const isAuth = LocalAuth.isAuthenticated();
  console.log('ProtectedRoute - isAuthenticated:', isAuth);
  
  if (!isAuth) {
    console.log('ProtectedRoute - redirecting to login');
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  useEffect(() => {
    console.log('App mounted');
    
    // Initialize the local authentication system
    LocalAuth.init();
    
    // Check initial auth state
    const isAuth = LocalAuth.isAuthenticated();
    console.log('Initial auth state:', isAuth);
    
    // Check if there's a JWT token in local storage
    const token = localStorage.getItem('token');
    if (token) {
      console.log('Found token in localStorage');
    } else {
      console.log('No token found in localStorage');
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <DebugRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
            <Route
              path="/rooms"
              element={
                <ProtectedRoute>
                  <Rooms />
                </ProtectedRoute>
              }
            />
            <Route
              path="/board/:roomId"
              element={
                <ProtectedRoute>
                  <Whiteboard />
                </ProtectedRoute>
              }
            />
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/rooms" replace />} />
        </Routes>
        </DebugRouter>
      </Router>
    </ThemeProvider>
  );
}

export default App;
