import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSocket, initSocket, joinVillageRoom, joinWorkRoom } from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [socketConnected, setSocketConnected] = useState(false);

  // Initialize socket connection when user is authenticated
  useEffect(() => {
    if (isAuthenticated() && user?.village) {
      const token = localStorage.getItem('token');
      if (token) {
        const socket = initSocket(token);
        
        socket.on('connect', () => {
          console.log('Socket connected:', socket.id);
          setSocketConnected(true);
          
          // Join village room
          joinVillageRoom(user.village);
        });

        socket.on('disconnect', () => {
          console.log('Socket disconnected');
          setSocketConnected(false);
        });

        socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error.message);
          setSocketConnected(false);
        });

        // Cleanup on unmount
        return () => {
          if (socket) {
            socket.disconnect();
          }
        };
      }
    }
  }, [isAuthenticated, user?.village]);

  const value = {
    socket: getSocket(),
    socketConnected,
    joinVillageRoom: (villageId) => joinVillageRoom(villageId),
    joinWorkRoom: (workId) => joinWorkRoom(workId)
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};