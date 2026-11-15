import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const heartbeatInterval = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    if (!isAuthenticated || !token) {
      // Clean up if not authenticated
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Create socket connection - use base URL without /api path
    const socketUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const socketInstance = io(socketUrl, {
      auth: {
        token,
        sessionId: generateSessionId(),
        deviceInfo: getDeviceInfo(),
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socketInstance.on('connect', () => {
      console.log('🔌 Socket connected:', socketInstance.id);
      setIsConnected(true);
      reconnectAttempts.current = 0;
      
      // Start heartbeat
      startHeartbeat(socketInstance);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setIsConnected(false);
      stopHeartbeat();
    });

    socketInstance.on('connect_error', (error) => {
      console.error('🔌 Socket connection error:', error.message);
      reconnectAttempts.current++;
      if (reconnectAttempts.current >= maxReconnectAttempts) {
        console.error('🔌 Max reconnection attempts reached');
      }
    });

    socketInstance.on('heartbeat:ack', (data) => {
      // Heartbeat acknowledged
    });

    setSocket(socketInstance);

    // Cleanup on unmount or token change
    return () => {
      stopHeartbeat();
      socketInstance.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token]);

  // Start heartbeat mechanism (every 30 seconds)
  const startHeartbeat = useCallback((socketInstance) => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }
    
    heartbeatInterval.current = setInterval(() => {
      if (socketInstance.connected) {
        socketInstance.emit('heartbeat', { timestamp: new Date().toISOString() });
      }
    }, 30000); // 30 seconds
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }
  }, []);

  // Generate unique session ID
  function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // Get device info
  function getDeviceInfo() {
    const ua = navigator.userAgent;
    let deviceInfo = 'Unknown Device';
    
    if (ua.includes('Mobile')) deviceInfo = 'Mobile';
    else if (ua.includes('Tablet')) deviceInfo = 'Tablet';
    else deviceInfo = 'Desktop';
    
    if (ua.includes('Chrome')) deviceInfo += ' - Chrome';
    else if (ua.includes('Firefox')) deviceInfo += ' - Firefox';
    else if (ua.includes('Safari')) deviceInfo += ' - Safari';
    else if (ua.includes('Edge')) deviceInfo += ' - Edge';
    
    return deviceInfo;
  }

  const value = {
    socket,
    isConnected,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};