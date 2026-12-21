import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

class BoardService {
    static async saveBoard(roomId, boardData, userId) {
        try {
            const response = await axios.post(`${API_URL}/boards/${roomId}`, {
                roomId,
                boardData,
                userId
            }, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error saving board:', error);
            throw error.response?.data || error;
        }
    }

    static async getBoard(roomId) {
        try {
            const response = await axios.get(`${API_URL}/boards/${roomId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error loading board:', error);
            throw error.response?.data || error;
        }
    }

    static async getUserBoards() {
        try {
            const response = await axios.get(`${API_URL}/boards`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching user boards:', error);
            throw error.response?.data || error;
        }
    }

    static async deleteBoard(roomId) {
        try {
            const response = await axios.delete(`${API_URL}/boards/${roomId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error deleting board:', error);
            throw error.response?.data || error;
        }
    }
}

export default BoardService; 