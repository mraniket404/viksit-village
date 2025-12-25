const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const votingRoutes = require('./routes/votingRoutes');
const villageRoutes = require('./routes/villageRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import middleware
const { errorHandler } = require('./middleware/error');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST']
  },
  transports: ['websocket', 'polling']
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: 'Too many requests from this IP, please try again later.'
});

// Security and middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Static folder for uploads
app.use('/uploads', express.static('uploads'));

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB Atlas Connected Successfully');
    
    // Create indexes
    await mongoose.connection.db.collection('users').createIndex({ phone: 1 }, { unique: true });
    await mongoose.connection.db.collection('votes').createIndex({ user: 1, work: 1 }, { unique: true });
    console.log('✅ Database indexes created');
    
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

connectDB();

// Create default village
const createDefaultVillage = async () => {
  try {
    const Village = require('./models/Village');
    const existingVillage = await Village.findOne({ code: 'AMP001' });
    
    if (!existingVillage) {
      const defaultVillage = new Village({
        name: 'Amarapur',
        code: 'AMP001',
        district: 'Sample District',
        state: 'Sample State',
        population: 1000
      });
      await defaultVillage.save();
      console.log('✅ Default village created');
    }
  } catch (error) {
    console.error('Error creating default village:', error);
  }
};

// Socket.io Authentication Middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || 
                  socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication error: Token required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id name role village');

    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    console.error('Socket authentication error:', error.message);
    next(new Error('Authentication error'));
  }
});

// Socket.io Connection Handling
io.on('connection', (socket) => {
  console.log(`🔌 New client connected: ${socket.id} (User: ${socket.user._id})`);

  // Join user to their village room
  socket.join(`village_${socket.user.village}`);
  
  // Join user's personal notification room
  socket.join(`user_${socket.user._id}`);
  
  console.log(`👤 User ${socket.user._id} joined village ${socket.user.village}`);
  
  // Send welcome notification
  socket.emit('notification', {
    id: Date.now().toString(),
    type: 'welcome',
    title: 'Welcome to Gram Samadhan',
    message: 'You are now connected to real-time notifications',
    timestamp: new Date(),
    read: false
  });

  // Handle notification read
  socket.on('read-notification', (notificationId) => {
    console.log(`User ${socket.user._id} read notification ${notificationId}`);
    // You can update notification status in database here
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Make io available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/voting', votingRoutes);
app.use('/api/village', villageRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    service: 'Gram Samadhan Backend API',
    version: '1.0.0',
    socketConnections: io.engine.clientsCount
  });
});

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Gram Samadhan Backend API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      complaints: '/api/complaints',
      voting: '/api/voting',
      village: '/api/village',
      admin: '/api/admin',
      health: '/api/health'
    },
    documentation: 'Coming soon...'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Error handling middleware
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
  server.close(() => process.exit(1));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
  console.log(`🔗 Health: http://localhost:${PORT}/api/health`);
  console.log(`🌐 Frontend: ${process.env.FRONTEND_URL}`);
  console.log(`📊 MongoDB: Connected to Atlas`);
  
  // Create default village
  await createDefaultVillage();
});