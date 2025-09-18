const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { initConnection, initializeDatabase } = require('./config/database');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});
app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Initialize database and start server
const startServer = async () => {
  console.log('🔄 Starting server...');

  let dbConnected = false;

  try {
    // Try to initialize database connection
    dbConnected = await initConnection();

    if (dbConnected) {
      // Initialize database tables
      await initializeDatabase();
      console.log('✅ Database initialized successfully');
    }
  } catch (error) {
    console.log('⚠️  Database connection failed:', error.message);
    console.log('💡 Server will start without database features');
  }

  if (!dbConnected) {
    console.log('⚠️  Database not connected - server will start but database features will be unavailable');
    console.log('💡 To fix this:');
    console.log('   1. Install and start MySQL server');
    console.log('   2. Create database: CREATE DATABASE nginx_analytics;');
    console.log('   3. Update .env file with correct database credentials');
  }

  // Start server regardless of database status
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    console.log(`🔗 Frontend proxy: http://localhost:3000`);

    if (!dbConnected) {
      console.log('⚠️  Database features are disabled');
    }
  });
};

startServer();
