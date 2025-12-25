import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Show notification as toast
  const showNotificationToast = (notification) => {
    const { type, title, message, data } = notification;
    
    let icon = '📢';
    let duration = 5000;
    
    switch (type) {
      case 'new_complaint':
        icon = '📢';
        break;
      case 'new_voting':
        icon = '🗳️';
        break;
      case 'voting_result':
        icon = notification.title.includes('Approved') ? '🎉' : '⚠️';
        break;
      case 'vote_upvote':
        icon = '👍';
        break;
      case 'comment_added':
        icon = '💬';
        break;
      case 'welcome':
        icon = '👋';
        break;
      default:
        icon = '📢';
    }

    toast.custom((t) => (
      <div
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
      >
        <div className="flex-1 w-0 p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0 pt-0.5">
              <span className="text-2xl">{icon}</span>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-900">
                {title}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {message}
              </p>
              {data && (
                <div className="mt-2 text-xs text-gray-400">
                  {data.complaintId && `Complaint ID: ${data.complaintId}`}
                  {data.workId && `Work ID: ${data.workId}`}
                  {data.approvalRate && `Approval: ${data.approvalRate}%`}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex border-l border-gray-200">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Close
          </button>
        </div>
      </div>
    ), {
      duration: duration,
      position: 'top-right',
    });
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    setUnreadCount(0);
  };

  // Mark single notification as read
  const markAsRead = (id) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  // Clear all notifications
  const clearNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  // Join a specific room
  const joinRoom = (roomType, roomId) => {
    if (socket && roomId) {
      switch (roomType) {
        case 'work':
          socket.emit('join-work', roomId);
          break;
        case 'village':
          socket.emit('join-village', roomId);
          break;
        default:
          console.warn('Unknown room type:', roomType);
      }
    }
  };

  // Leave a room
  const leaveRoom = (roomType, roomId) => {
    if (socket && roomId) {
      switch (roomType) {
        case 'work':
          socket.emit('leave-work', roomId);
          break;
        default:
          console.warn('Unknown room type:', roomType);
      }
    }
  };

  // Send vote update
  const sendVoteUpdate = (workId, voteType) => {
    if (socket && workId && voteType) {
      socket.emit('vote-update', {
        workId,
        voteType,
        timestamp: new Date()
      });
    }
  };

  // Send new comment
  const sendNewComment = (complaintId, comment) => {
    if (socket && complaintId && comment) {
      socket.emit('new-comment', {
        complaintId,
        comment,
        timestamp: new Date()
      });
    }
  };

  // Send complaint support
  const sendComplaintSupport = (complaintId) => {
    if (socket && complaintId) {
      socket.emit('support-complaint', {
        complaintId,
        timestamp: new Date()
      });
    }
  };

  // Initialize socket connection
  const initSocketConnection = useCallback(() => {
    if (!isAuthenticated() || !user || isInitialized) return;

    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token found for socket connection');
      return;
    }

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    console.log('🔌 Initializing socket connection...');

    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    // Connection events
    newSocket.on('connect', () => {
      console.log('✅ Socket connected successfully:', newSocket.id);
      setIsConnected(true);
      setIsInitialized(true);
      
      // Join village room automatically
      if (user.village) {
        const villageId = user.village._id || user.village;
        newSocket.emit('join-village', villageId);
        console.log(`📍 Joined village room: ${villageId}`);
      }
    });

    newSocket.on('connected', (data) => {
      console.log('🔌 Socket connection established:', data);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setIsConnected(false);
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        console.log('🔄 Server disconnected, attempting to reconnect...');
        setTimeout(() => {
          newSocket.connect();
        }, 1000);
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      setIsConnected(false);
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`🔄 Reconnection attempt ${attemptNumber}`);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log(`✅ Reconnected successfully after ${attemptNumber} attempts`);
      setIsConnected(true);
    });

    newSocket.on('reconnect_error', (error) => {
      console.error('❌ Reconnection error:', error.message);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('❌ Failed to reconnect');
    });

    // Notification event
    newSocket.on('notification', (notification) => {
      console.log('📢 Real-time notification received:', notification);
      
      const notificationWithId = {
        ...notification,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        read: false,
        timestamp: notification.timestamp || new Date()
      };
      
      // Add to notifications list
      setNotifications(prev => [notificationWithId, ...prev.slice(0, 49)]);
      setUnreadCount(prev => prev + 1);
      
      // Show toast notification
      showNotificationToast(notificationWithId);
      
      // Play notification sound (optional)
      if (typeof Audio !== 'undefined') {
        const audio = new Audio('/notification.mp3');
        audio.volume = 0.3;
        audio.play().catch(e => console.log('Audio play failed:', e));
      }
    });

    // Voting events
    newSocket.on('vote-added', (data) => {
      console.log('🗳️ New vote added:', data);
      toast.success(`New vote cast on work`);
    });

    newSocket.on('vote-updated', (data) => {
      console.log('📊 Vote updated:', data);
      // Update UI if user is viewing this work
    });

    newSocket.on('voting-activity', (data) => {
      console.log('🎯 Voting activity:', data);
    });

    newSocket.on('voting-result', (data) => {
      console.log('🏆 Voting result:', data);
      toast.success(`Voting completed: ${data.result}`);
    });

    // Complaint events
    newSocket.on('new-complaint', (data) => {
      console.log('📝 New complaint:', data);
    });

    newSocket.on('comment-added', (data) => {
      console.log('💬 New comment:', data);
      toast.success(`New comment on complaint`);
    });

    newSocket.on('complaint-supported', (data) => {
      console.log('👍 Complaint supported:', data);
      toast.success(`Someone supported a complaint`);
    });

    // User events
    newSocket.on('user-online', (data) => {
      console.log('👤 User online:', data);
    });

    newSocket.on('user-offline', (data) => {
      console.log('👤 User offline:', data);
    });

    setSocket(newSocket);
    return newSocket;
  }, [isAuthenticated, user, isInitialized]);

  // Initialize socket when user is authenticated
  useEffect(() => {
    if (isAuthenticated() && user && !socket && !isInitialized) {
      const newSocket = initSocketConnection();
      
      return () => {
        if (newSocket) {
          console.log('🔌 Cleaning up socket connection');
          newSocket.disconnect();
          setIsInitialized(false);
          setIsConnected(false);
        }
      };
    }
  }, [isAuthenticated, user, socket, isInitialized, initSocketConnection]);

  // Reconnect on token change
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && socket && !isConnected) {
      console.log('🔄 Token changed, reconnecting socket...');
      socket.disconnect();
      setSocket(null);
      setIsInitialized(false);
      initSocketConnection();
    }
  }, [localStorage.getItem('token')]);

  const value = {
    socket,
    isConnected,
    notifications,
    unreadCount,
    joinRoom,
    leaveRoom,
    sendVoteUpdate,
    sendNewComment,
    sendComplaintSupport,
    markAllAsRead,
    markAsRead,
    clearNotifications,
    showNotificationToast
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};