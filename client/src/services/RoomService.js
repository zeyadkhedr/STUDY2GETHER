import { api } from '../utils/api';
import LocalAuth from '../utils/api';

class RoomService {
  static async createRoom(roomData) {
    try {
      console.log('Creating room with data:', roomData);
      
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to create a room');
      }
      
      const response = await api.post('/rooms', roomData);
      
      console.log('Room creation response:', response.data);
      
      // Validate the response
      if (response.data && response.data.message === 'Invalid token') {
        // Clear authentication and throw error
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      
      if (!response.data || !response.data.id) {
        throw new Error('Invalid response from server');
      }
      
      return response.data;
    } catch (error) {
      console.error('Room creation error:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
        
        // Handle 401 Unauthorized errors
        if (error.response.status === 401) {
          LocalAuth.signOut();
          throw new Error('Your session has expired. Please log in again.');
        }
        
        throw error.response.data;
      }
      throw error;
    }
  }

  static async joinRoom(roomId, password) {
    try {
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to join a room');
      }
      
      const response = await api.post(
        `/rooms/${roomId}/join`,
        { password }
      );
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      throw error.response?.data || { message: 'Failed to join room' };
    }
  }

  static async getPublicRooms() {
    try {
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to view rooms');
      }
      
      const response = await api.get('/rooms');
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      throw error.response?.data || { message: 'Failed to fetch rooms' };
    }
  }

  static async getMyRooms() {
    try {
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to view your rooms');
      }
      
      const response = await api.get('/rooms/my-rooms');
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      throw error.response?.data || { message: 'Failed to fetch rooms' };
    }
  }

  static async getRoomDetails(roomId) {
    try {
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to view room details');
      }
      
      const response = await api.get(`/rooms/${roomId}`);
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      throw error.response?.data || { message: 'Failed to fetch room details' };
    }
  }

  static async leaveRoom(roomId) {
    try {
      // Check if user is authenticated
      if (!LocalAuth.isAuthenticated()) {
        throw new Error('You must be logged in to leave a room');
      }
      
      const response = await api.post(`/rooms/${roomId}/leave`);
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        LocalAuth.signOut();
        throw new Error('Your session has expired. Please log in again.');
      }
      throw error.response?.data || { message: 'Failed to leave room' };
    }
  }
}

export default RoomService; 