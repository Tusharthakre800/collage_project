
require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const { initializeStorage } = require('./config/storage');
const authRoutes = require('./routes/authRoutes');
const fileRoutes = require('./routes/fileRoutes');
const userRoutes = require('./routes/userRoutes');
const supportRoutes = require('./routes/supportRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const superAdminRoutes = require('./routes/superAdminRoutes');
const { errorHandler, AppError } = require('./middleware/errorHandler');
const socketService = require('./services/socketService');
const { generalApiLimiter, storageApiLimiter, loginRateLimiter, registerRateLimiter, forgotPasswordRateLimiter, resetPasswordRateLimiter } = require('./middleware/rateLimiter');

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Trust proxy for rate limiting behind load balancers (Cloud Run)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration - allow local development and configured frontend origins
const localOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
];
const configuredFrontendOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.FRONTEND_ALLOWED_ORIGINS || '').split(','),
]
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = [...new Set([...localOrigins, ...configuredFrontendOrigins])];

socketService.initialize(server, allowedOrigins);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // In development, allow any localhost origin
    if (process.env.NODE_ENV !== 'production' && origin.match(/^http:\/\/localhost:\d+$/)) {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

// Rate limiting - General API (higher limits for users, admin, dashboard, profile, statistics, etc.)
app.use('/api/users', generalApiLimiter);
app.use('/api/admin', generalApiLimiter);
app.use('/api/superadmin', generalApiLimiter);

// Rate limiting - Storage/File APIs (existing limits unchanged)
app.use('/api/files', storageApiLimiter);

// Stricter rate limiting for auth endpoints (IP-based)
app.use('/api/auth/login', loginRateLimiter);
app.use('/api/auth/register', registerRateLimiter);
app.use('/api/auth/forgot-password', forgotPasswordRateLimiter);
app.use('/api/auth/reset-password', resetPasswordRateLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// Health check endpoint

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SecureCloud API is running',
    health: '/api/health',
  });
});

app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/users', userRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/superadmin', superAdminRoutes);

// 404 handler for undefined routes
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global error handler
app.use(errorHandler);

// Validate configuration and initialize services
const validateConfig = () => {
  const requiredEnvVars = [
    'PORT',
    'GCP_PROJECT_ID',
    'GCS_BUCKET_NAME',
    'MONGODB_URI',
    'JWT_SECRET',
    'ENCRYPTION_KEY',
  ];

  const missing = requiredEnvVars.filter(
    (key) => !process.env[key] || process.env[key].startsWith('YOUR_')
  );

  if (missing.length > 0) {
    console.error('❌ Missing or default environment variables:');
    missing.forEach((key) => console.error(`  - ${key}`));
    console.error('\nPlease configure all variables in .env file before starting the server.');
    process.exit(1);
  }

  // Validate JWT_SECRET length
  if (process.env.JWT_SECRET.length < 32) {
    console.error('❌ JWT_SECRET must be at least 32 characters long');
    process.exit(1);
  }

  console.log('✅ Configuration validated');
};

// Start server
const startServer = async () => {
  try {
    // Validate configuration
    validateConfig();

    // Connect to MongoDB
    await connectDB();

    // Initialize Google Cloud Storage
    initializeStorage();

    // Start Express server
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    SecureCloud Backend                       ║
║                                                              ║
║  Server running on port ${PORT}                              ║
║  Environment: ${process.env.NODE_ENV || 'development'}                              ║
║  Health check: http://localhost:${PORT}/api/health           ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });

    // Handle graceful shutdown
    const gracefulShutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      
      // Stop Socket.IO heartbeat
      socketService.stopHeartbeat();
      
      server.close(async () => {
        await mongoose.connection.close();
        console.log('Server closed. Database connection closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

startServer();

module.exports = app;