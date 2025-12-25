import axios from 'axios';
import { io } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Socket.io instance
let socket = null;

// Add request interceptor for authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data, // Yeh line change karo - directly data return karo
  (error) => {
    if (error.response?.status === 401) {
      // Clear local storage and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('village');
      window.location.href = '/login';
    }
    
    // Better error handling
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error || 
                        error.message || 
                        'Network Error';
    
    return Promise.reject(new Error(errorMessage));
  }
);

// Auth API
export const authAPI = {
  sendOTP: async (phone) => {
    const response = await api.post('/auth/login', { phone });
    return response;
  },

  verifyOTP: async (phone, otp) => {
    const response = await api.post('/auth/verify', { phone, otp });
    return response;
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response;
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    return response;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('village');
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    return response;
  }
};

// Complaint API
export const complaintAPI = {
  submitComplaint: async (complaintData) => {
    const response = await api.post('/complaints', complaintData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  getComplaints: async (params = {}) => {
    const response = await api.get('/complaints', { params });
    return response;
  },

  getComplaintById: async (id) => {
    const response = await api.get(`/complaints/${id}`);
    return response;
  },

  supportComplaint: async (id) => {
    const response = await api.post(`/complaints/${id}/support`);
    return response;
  },

  addComment: async (id, comment) => {
    const response = await api.post(`/complaints/${id}/comment`, comment);
    return response;
  }
};

// Voting API
export const votingAPI = {
  getActiveVotings: async () => {
    const response = await api.get('/voting/active');
    return response;
  },

  getVotingDetails: async (id) => {
    const response = await api.get(`/voting/${id}`);
    return response;
  },

  submitVote: async (workId, voteData) => {
    const formData = new FormData();
    formData.append('voteType', voteData.voteType);
    
    if (voteData.ratings) {
      formData.append('ratings', JSON.stringify(voteData.ratings));
    }
    
    if (voteData.comment) {
      formData.append('comment', voteData.comment);
    }
    
    // Add photos if any
    if (voteData.photos && voteData.photos.length > 0) {
      voteData.photos.forEach((photo) => {
        if (photo.file) {
          formData.append('photos', photo.file);
        }
      });
    }
    
    const response = await api.post(`/voting/${workId}/vote`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  getVotingResults: async (id) => {
    const response = await api.get(`/voting/${id}/results`);
    return response;
  },

  getCompletedVotings: async (params = {}) => {
    const response = await api.get('/voting/completed', { params });
    return response;
  }
};

// Village API
export const villageAPI = {
  getVillageStats: async () => {
    const response = await api.get('/village/stats');
    return response;
  },

  getVillageRating: async () => {
    const response = await api.get('/village/rating');
    return response;
  },

  getLeaderboard: async () => {
    const response = await api.get('/village/leaderboard');
    return response;
  },

  getVillageResidents: async (params = {}) => {
    const response = await api.get('/village/residents', { params });
    return response;
  },

  getSarpanchPerformance: async () => {
    const response = await api.get('/village/performance');
    return response;
  }
};

// Socket.io functions
export const initSocket = (token) => {
  if (!socket) {
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    
    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
    });
  }
  return socket;
};

export const getSocket = () => socket;

export const joinVillageRoom = (villageId) => {
  if (socket) {
    socket.emit('join-village', villageId);
  }
};

export const joinWorkRoom = (workId) => {
  if (socket) {
    socket.emit('join-work', workId);
  }
};

export default api;