import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds timeout
  validateStatus: function (status) {
    return status >= 200 && status < 500; // Accept all status codes less than 500
  }
});

// Add a request interceptor
api.interceptors.request.use(
  (config) => {
    // Add token to request headers
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error);
      if (error.code === 'ECONNABORTED') {
        throw new Error('Request timeout - please try again');
      }
      throw new Error('Network error - please check your connection and try again');
    }

    // Handle 401 errors
    if (error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // Clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      
      return Promise.reject(new Error('Session expired - please login again'));
    }

    // Handle other errors
    if (error.response.data && error.response.data.message) {
      throw new Error(error.response.data.message);
    }

    return Promise.reject(error);
  }
);

// Auth service that uses the server API
const LocalAuth = {
    // Initialize from localStorage
    init() {
        try {
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('user');
            
            if (token && user) {
                console.log('Found existing authentication data');
            } else {
                console.log('No authentication data found');
            }
        } catch (error) {
            console.error('Error initializing auth:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
    },

    // Sign in
    async signIn(email, password) {
        console.log('Attempting to sign in with:', { email });
        
        try {
            const response = await api.post('/auth/signin', { email, password });
            
            if (!response.data || !response.data.token) {
                throw new Error('Invalid response from server');
            }
            
            const { token, user } = response.data;
            console.log('Sign in successful, got token and user data');
            
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            
            return { token, user };
        } catch (error) {
            console.error('Sign in error:', error);
            throw error.response?.data?.message 
                ? new Error(error.response.data.message) 
                : error;
        }
    },

    // Sign in as guest
    async guestSignIn() {
        try {
            const response = await api.post('/auth/guest');
            
            if (!response.data || !response.data.token) {
                throw new Error('Invalid response from server');
            }
            
            const { token, user } = response.data;
            console.log('Guest sign in successful, got token and user data');
            
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            
            return { token, user };
        } catch (error) {
            console.error('Guest sign in error:', error);
            throw error.response?.data?.message 
                ? new Error(error.response.data.message) 
                : error;
        }
    },

    // Check if user is authenticated
    isAuthenticated() {
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        
        return !!(token && user);
    },

    // Get current user
    getCurrentUser() {
        const userStr = localStorage.getItem('user');
        if (!userStr) return null;

        try {
            return JSON.parse(userStr);
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    },

    // Sign out
    signOut() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
};

// Initialize the auth system
LocalAuth.init();

export default LocalAuth;
export { api }; 