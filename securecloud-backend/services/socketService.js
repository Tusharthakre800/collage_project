const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

class SocketService {
  constructor() {
    this.io = null;
    this.userSockets = new Map(); // userId -> Set of socketIds
    this.socketUser = new Map(); // socketId -> { userId, sessionId, connectedAt }
    this.heartbeatInterval = null;
  }

  /**
   * Initialize Socket.IO server
   */
  initialize(server) {
    this.io = new Server(server, {
      cors: {
        origin: [
          'http://localhost:3000',
          'http://localhost:5173',
          'http://localhost:5174',
          'http://localhost:5175',
          'http://127.0.0.1:3000',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:5174',
          'http://127.0.0.1:5175',
        ].filter(Boolean),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // Authentication middleware for Socket.IO
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.query.token;
        
        if (!token) {
          return next(new AppError('Authentication required', 401));
        }

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Find user
        const user = await User.findById(decoded.id).select('-password');
        
        if (!user) {
          return next(new AppError('User not found', 401));
        }

        if (user.isBlocked) {
          return next(new AppError('Account is blocked', 403));
        }

        // Attach user to socket
        socket.user = user;
        socket.userId = user._id.toString();
        next();
      } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
          return next(new AppError('Invalid or expired token', 401));
        }
        next(error);
      }
    });

    // Handle connections
    this.io.on('connection', (socket) => this.handleConnection(socket));

    // Start heartbeat mechanism
    this.startHeartbeat();

    console.log('✅ Socket.IO server initialized');
    return this.io;
  }

  /**
   * Handle new socket connection
   */
  async handleConnection(socket) {
    const userId = socket.userId;
    const sessionId = socket.handshake.auth.sessionId || socket.id;
    const deviceInfo = socket.handshake.auth.deviceInfo || 'Unknown Device';
    const ipAddress = socket.handshake.address;
    const userAgent = socket.handshake.headers['user-agent'] || 'Unknown';

    console.log(`🔌 User connected: ${socket.user.name} (${userId}) - Socket: ${socket.id}`);

    // Register socket for this user
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId).add(socket.id);

    // Track socket-user mapping
    this.socketUser.set(socket.id, {
      userId,
      sessionId,
      connectedAt: new Date(),
      lastHeartbeat: new Date(),
    });

    // Update user's active sessions in database
    await this.updateUserSession(userId, sessionId, deviceInfo, ipAddress, userAgent, 'connect');

    // Update user online status
    await this.setUserOnline(userId, true);

    // Notify admin dashboard about user online
    this.io.to('admin').emit('user:online', {
      userId,
      name: socket.user.name,
      email: socket.user.email,
      timestamp: new Date(),
    });

    // Handle heartbeat from client
    socket.on('heartbeat', async (data) => {
      await this.handleHeartbeat(socket, data);
    });

    // Handle disconnection
    socket.on('disconnect', async (reason) => {
      await this.handleDisconnect(socket, reason);
    });

    // Handle manual status update (optional)
    socket.on('status:update', async (data) => {
      // Client can send custom status updates
      this.io.to('admin').emit('user:status', {
        userId,
        ...data,
        timestamp: new Date(),
      });
    });

    // Join admin room if user is admin
    if (socket.user.role === 'admin') {
      socket.join('admin');
      console.log(`👑 Admin joined admin room: ${socket.user.name}`);
    }
  }

  /**
   * Handle heartbeat from client
   */
  async handleHeartbeat(socket, data) {
    const userId = socket.userId;
    const socketInfo = this.socketUser.get(socket.id);

    if (socketInfo) {
      socketInfo.lastHeartbeat = new Date();
      
      // Update session lastHeartbeat in database
      await User.findByIdAndUpdate(userId, {
        $set: {
          'activeSessions.$[elem].lastHeartbeat': new Date(),
        },
      }, {
        arrayFilters: [{ 'elem.sessionId': socketInfo.sessionId }],
      });

      // Update lastSeen
      await User.findByIdAndUpdate(userId, { lastSeen: new Date() });
    }

    // Acknowledge heartbeat
    socket.emit('heartbeat:ack', { timestamp: new Date() });
  }

  /**
   * Handle disconnection
   */
  async handleDisconnect(socket, reason) {
    const userId = socket.userId;
    const socketInfo = this.socketUser.get(socket.id);

    console.log(`🔌 User disconnected: ${socket.user.name} (${userId}) - Reason: ${reason}`);

    // Remove socket from user's socket set
    const userSocketSet = this.userSockets.get(userId);
    if (userSocketSet) {
      userSocketSet.delete(socket.id);
      
      // If no more sockets for this user, mark as offline
      if (userSocketSet.size === 0) {
        this.userSockets.delete(userId);
        await this.setUserOnline(userId, false);
        
        // Remove session from database
        if (socketInfo?.sessionId) {
          await this.removeUserSession(userId, socketInfo.sessionId);
        }

        // Notify admin dashboard about user offline
        this.io.to('admin').emit('user:offline', {
          userId,
          name: socket.user.name,
          email: socket.user.email,
          timestamp: new Date(),
        });
      }
    }

    // Clean up socket mapping
    this.socketUser.delete(socket.id);
  }

  /**
   * Set user online/offline status
   */
  async setUserOnline(userId, isOnline) {
    await User.findByIdAndUpdate(userId, {
      isOnline,
      lastSeen: isOnline ? undefined : new Date(),
    });

    // Broadcast status change to all connected clients (if needed)
    this.io.emit('user:status:change', {
      userId,
      isOnline,
      timestamp: new Date(),
    });
  }

  /**
   * Update user's active session in database
   */
  async updateUserSession(userId, sessionId, deviceInfo, ipAddress, userAgent, action) {
    if (action === 'connect') {
      // Check if session already exists
      const user = await User.findById(userId);
      const existingSession = user.activeSessions?.find(s => s.sessionId === sessionId);
      
      if (existingSession) {
        // Update existing session
        await User.findByIdAndUpdate(userId, {
          $set: {
            'activeSessions.$[elem].lastHeartbeat': new Date(),
            'activeSessions.$[elem].deviceInfo': deviceInfo,
            'activeSessions.$[elem].ipAddress': ipAddress,
            'activeSessions.$[elem].userAgent': userAgent,
          },
        }, {
          arrayFilters: [{ 'elem.sessionId': sessionId }],
        });
      } else {
        // Add new session
        await User.findByIdAndUpdate(userId, {
          $push: {
            activeSessions: {
              sessionId,
              deviceInfo,
              ipAddress,
              userAgent,
              connectedAt: new Date(),
              lastHeartbeat: new Date(),
            },
          },
        });
      }
    }
  }

  /**
   * Remove user's session from database
   */
  async removeUserSession(userId, sessionId) {
    await User.findByIdAndUpdate(userId, {
      $pull: {
        activeSessions: { sessionId },
      },
    });
  }

  /**
   * Start heartbeat mechanism - check for stale connections every 30 seconds
   */
  startHeartbeat() {
    // Clear any existing interval
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      const now = new Date();
      const staleThreshold = 90000; // 90 seconds (3 missed heartbeats at 30s interval)

      // Check all tracked sockets for stale connections
      for (const [socketId, info] of this.socketUser.entries()) {
        const timeSinceHeartbeat = now - new Date(info.lastHeartbeat);
        
        if (timeSinceHeartbeat > staleThreshold) {
          // Socket is stale, force disconnect
          const socket = this.io.sockets.sockets.get(socketId);
          if (socket) {
            console.log(`⚠️ Stale connection detected for user ${info.userId}, disconnecting...`);
            socket.disconnect(true);
          }
        }
      }

      // Also check database for users who should be marked offline
      // (users with no active sockets but isOnline = true)
      const onlineUsers = await User.find({ isOnline: true }).select('_id');
      for (const user of onlineUsers) {
        if (!this.userSockets.has(user._id.toString())) {
          // User has no active sockets but is marked online - mark offline
          await this.setUserOnline(user._id, false);
          
          // Clean up their sessions
          await User.findByIdAndUpdate(user._id, {
            $set: { activeSessions: [] },
          });
          
          console.log(`🔄 Cleaned up stale online status for user ${user._id}`);
        }
      }
    }, 30000); // Run every 30 seconds

    console.log('💓 Heartbeat mechanism started (30s interval)');
  }

  /**
   * Stop heartbeat mechanism
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
      console.log('💓 Heartbeat mechanism stopped');
    }
  }

  /**
   * Get online user count
   */
  getOnlineUserCount() {
    return this.userSockets.size;
  }

  /**
   * Get all online users with details
   */
  async getOnlineUsers() {
    const userIds = Array.from(this.userSockets.keys());
    const users = await User.find({ _id: { $in: userIds } })
      .select('name email lastSeen lastLogin activeSessions isOnline')
      .lean();
    
    return users.map(user => ({
      ...user,
      socketCount: this.userSockets.get(user._id.toString())?.size || 0,
    }));
  }

  /**
   * Broadcast to all connected clients
   */
  broadcast(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  /**
   * Send to specific user
   */
  sendToUser(userId, event, data) {
    if (this.io) {
      const sockets = this.userSockets.get(userId.toString());
      if (sockets) {
        sockets.forEach(socketId => {
          this.io.to(socketId).emit(event, data);
        });
      }
    }
  }

  /**
   * Get Socket.IO instance
   */
  getIO() {
    return this.io;
  }
}

// Export singleton instance
module.exports = new SocketService();