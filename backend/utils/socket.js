const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

class SocketService {
  constructor(server) {
    this.io = socketIo(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true,
        methods: ['GET', 'POST']
      },
      transports: ['websocket', 'polling']
    });

    this.initializeMiddleware();
    this.initializeEvents();
  }

  initializeMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || 
                     socket.handshake.headers.authorization?.split(' ')[1];
        
        if (!token) {
          return next(new Error('Authentication error: Token required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('_id role village isActive');

        if (!user || !user.isActive) {
          return next(new Error('Authentication error: User not found or inactive'));
        }

        socket.user = user;
        next();
      } catch (error) {
        console.error('Socket authentication error:', error.message);
        next(new Error('Authentication error'));
      }
    });
  }

  initializeEvents() {
    this.io.on('connection', (socket) => {
      console.log(`🔌 New client connected: ${socket.id} (User: ${socket.user._id})`);

      // Join user to their village room
      socket.join(`village_${socket.user.village}`);
      socket.emit('connected', { 
        message: 'Connected to Gram Samadhan real-time service',
        userId: socket.user._id,
        villageId: socket.user.village
      });

      // Join specific work room
      socket.on('join-work', (workId) => {
        socket.join(`work_${workId}`);
        console.log(`User ${socket.user._id} joined work room: ${workId}`);
      });

      // Leave work room
      socket.on('leave-work', (workId) => {
        socket.leave(`work_${workId}`);
      });

      // Get active connections in a room
      socket.on('get-room-users', async (room, callback) => {
        const sockets = await this.io.in(room).fetchSockets();
        const users = sockets.map(s => s.user._id);
        callback({ room, userCount: users.length, users });
      });

      // Handle voting update
      socket.on('vote-update', (data) => {
        const { workId, voteType } = data;
        
        // Broadcast to work room (excluding sender)
        socket.to(`work_${workId}`).emit('vote-added', {
          workId,
          voteType,
          userId: socket.user._id,
          timestamp: new Date()
        });

        // Also update village room
        socket.to(`village_${socket.user.village}`).emit('voting-activity', {
          workId,
          type: 'vote',
          userId: socket.user._id
        });
      });

      // Handle comment on complaint
      socket.on('new-comment', (data) => {
        const { complaintId, comment } = data;
        
        socket.to(`village_${socket.user.village}`).emit('comment-added', {
          complaintId,
          comment,
          userId: socket.user._id,
          timestamp: new Date()
        });
      });

      // Handle complaint support
      socket.on('support-complaint', (data) => {
        const { complaintId } = data;
        
        socket.to(`village_${socket.user.village}`).emit('complaint-supported', {
          complaintId,
          supporterId: socket.user._id,
          timestamp: new Date()
        });
      });

      // Handle typing indicator
      socket.on('typing-start', (data) => {
        const { room, type } = data;
        socket.to(room).emit('user-typing', {
          userId: socket.user._id,
          type,
          timestamp: new Date()
        });
      });

      socket.on('typing-stop', (data) => {
        const { room } = data;
        socket.to(room).emit('user-stopped-typing', {
          userId: socket.user._id
        });
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
        
        // Notify village room about user leaving
        socket.to(`village_${socket.user.village}`).emit('user-offline', {
          userId: socket.user._id,
          timestamp: new Date()
        });
      });

      // Error handling
      socket.on('error', (error) => {
        console.error('Socket error:', error);
      });
    });
  }

  // Broadcast new complaint to village
  broadcastNewComplaint(villageId, complaint) {
    this.io.to(`village_${villageId}`).emit('new-complaint', {
      type: 'new_complaint',
      complaintId: complaint._id,
      title: complaint.title,
      category: complaint.category,
      priority: complaint.priority,
      reportedBy: complaint.user?.name || 'Anonymous',
      createdAt: complaint.createdAt
    });
  }

  // Broadcast new work for voting
  broadcastNewVoting(villageId, work) {
    this.io.to(`village_${villageId}`).emit('new-voting', {
      type: 'new_voting',
      workId: work._id,
      title: work.title,
      deadline: work.voting.endDate,
      sarpanch: work.sarpanch?.name || 'Sarpanch',
      createdAt: new Date()
    });
  }

  // Broadcast voting update
  broadcastVoteUpdate(workId, voteData) {
    this.io.to(`work_${workId}`).emit('vote-updated', {
      type: 'vote_update',
      workId,
      totalVotes: voteData.totalVotes,
      approveVotes: voteData.approveVotes,
      rejectVotes: voteData.rejectVotes,
      approvalRate: voteData.approvalRate,
      updatedAt: new Date()
    });

    // Also notify village
    const villageId = voteData.villageId;
    if (villageId) {
      this.io.to(`village_${villageId}`).emit('voting-progress', {
        workId,
        approvalRate: voteData.approvalRate,
        votesNeeded: voteData.votesNeeded
      });
    }
  }

  // Broadcast voting result
  broadcastVotingResult(villageId, result) {
    this.io.to(`village_${villageId}`).emit('voting-result', {
      type: 'voting_result',
      workId: result.workId,
      result: result.result,
      approvalRate: result.approvalRate,
      ratingImpact: result.ratingImpact,
      finalizedAt: new Date()
    });
  }

  // Broadcast complaint status change
  broadcastComplaintStatus(complaintId, villageId, oldStatus, newStatus) {
    this.io.to(`village_${villageId}`).emit('complaint-status-change', {
      type: 'complaint_status',
      complaintId,
      oldStatus,
      newStatus,
      updatedAt: new Date()
    });
  }

  // Broadcast village rating update
  broadcastRatingUpdate(villageId, oldRating, newRating, changeReason) {
    this.io.to(`village_${villageId}`).emit('rating-updated', {
      type: 'rating_update',
      oldRating,
      newRating,
      change: (newRating - oldRating).toFixed(2),
      reason: changeReason,
      updatedAt: new Date()
    });
  }

  // Send private message to user
  sendToUser(userId, event, data) {
    this.io.to(`user_${userId}`).emit(event, data);
  }

  // Get connected users count for a village
  async getVillageOnlineCount(villageId) {
    const sockets = await this.io.in(`village_${villageId}`).fetchSockets();
    return sockets.length;
  }

  // Get server stats
  getServerStats() {
    const sockets = this.io.sockets.sockets;
    const stats = {
      totalConnections: sockets.size,
      villages: {},
      timestamp: new Date()
    };

    // Count connections per village
    sockets.forEach(socket => {
      if (socket.user && socket.user.village) {
        const villageId = socket.user.village.toString();
        stats.villages[villageId] = (stats.villages[villageId] || 0) + 1;
      }
    });

    return stats;
  }
}

module.exports = SocketService; 