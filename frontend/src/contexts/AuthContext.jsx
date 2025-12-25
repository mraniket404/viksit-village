import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [village, setVillage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [otpSent, setOtpSent] = useState(false);

  // Load user from localStorage on mount
  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');
        const savedVillage = localStorage.getItem('village');
        
        if (token && savedUser) {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
          
          if (savedVillage) {
            setVillage(JSON.parse(savedVillage));
          }
          
          // Try to refresh user data from server
          try {
            const profile = await authAPI.getProfile();
            if (profile && profile.user) {
              setUser(profile.user);
              localStorage.setItem('user', JSON.stringify(profile.user));
            }
          } catch (profileError) {
            console.log('Using cached user data');
          }
        }
      } catch (error) {
        console.error('Error loading user:', error);
        logout();
      } finally {
        setLoading(false);
      }
    };
    
    loadUser();
  }, []);

  // Send OTP
  const sendOTP = async (phone) => {
    try {
      setLoading(true);
      const response = await authAPI.sendOTP(phone);
      setOtpSent(true);
      toast.success('OTP sent successfully!');
      return response;
    } catch (error) {
      toast.error(error.message || 'Failed to send OTP');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and login
  const verifyOTP = async (phone, otp) => {
    try {
      setLoading(true);
      const response = await authAPI.verifyOTP(phone, otp);
      
      if (!response || !response.user) {
        throw new Error('Invalid response from server');
      }
      
      setUser(response.user);
      setVillage(response.village);
      setOtpSent(false);
      
      // Store in localStorage
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      
      if (response.village) {
        localStorage.setItem('village', JSON.stringify(response.village));
      }
      
      toast.success('Login successful!');
      return response;
    } catch (error) {
      toast.error(error.message || 'Invalid OTP');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = async () => {
    try {
      await authAPI.logout();
      setUser(null);
      setVillage(null);
      setOtpSent(false);
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('village');
      
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear local storage even if API call fails
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('village');
      setUser(null);
      setVillage(null);
    }
  };

  // Update profile
  const updateProfile = async (profileData) => {
    try {
      setLoading(true);
      const response = await authAPI.updateProfile(profileData);
      
      if (response && response.data && response.data.user) {
        setUser(prev => ({ ...prev, ...response.data.user }));
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      toast.success('Profile updated successfully');
      return response;
    } catch (error) {
      toast.error(error.message || 'Failed to update profile');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    return !!user && !!localStorage.getItem('token');
  };

  // Check user role
  const hasRole = (role) => {
    return user?.role === role;
  };

  // Get user points
  const getUserPoints = () => {
    return user?.communityPoints || 0;
  };

  const value = {
    user,
    village,
    loading,
    otpSent,
    sendOTP,
    verifyOTP,
    logout,
    updateProfile,
    isAuthenticated,
    hasRole,
    getUserPoints,
    setUser,
    setVillage
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};