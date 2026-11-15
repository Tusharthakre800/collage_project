import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Bell, LogOut, User, Menu, X, Shield, MessageSquareText, Check } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import Avatar from './Avatar';
import SupportTicketModal from './SupportTicketModal';
import { notificationsAPI } from '../services/api';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { isConnected, socket } = useSocket();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await notificationsAPI.list(5);
      setNotifications(response.data.data.notifications);
      setUnreadCount(response.data.data.unreadCount);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load notifications');
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 60000);
    window.addEventListener('securecloud:notifications-changed', loadNotifications);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('securecloud:notifications-changed', loadNotifications);
    };
  }, [isAuthenticated, loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleNewNotification = (notification) => {
      setNotifications((current) => [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 5));
      setUnreadCount((count) => count + (notification.isRead ? 0 : 1));
    };
    socket.on('notification:new', handleNewNotification);
    return () => socket.off('notification:new', handleNewNotification);
  }, [socket]);

  const markNotificationRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications((current) => current.map((item) => (
        item._id === id ? { ...item, isRead: true } : item
      )));
      setUnreadCount((count) => Math.max(0, count - 1));
      window.dispatchEvent(new Event('securecloud:notifications-changed'));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update notification');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setUserMenuOpen(false);
  };

  if (!isAuthenticated) return null;

  return (
    <>
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <NavLink to="/dashboard" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
            <span className="text-xl font-bold text-gray-900">SecureCloud</span>
          </NavLink>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            <NavLink 
              to="/dashboard" 
              className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </NavLink>
            <NavLink 
              to="/files" 
              className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Files
            </NavLink>
            <NavLink 
              to="/profile" 
              className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Profile
            </NavLink>
            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
            >
              <MessageSquareText className="w-4 h-4 mr-1 inline" />
              Help / Support
            </button>
            {user?.role === 'admin' && (
              <NavLink 
                to="/admin/dashboard" 
                className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-violet-50 text-violet-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Shield className="w-4 h-4 mr-1 inline" />
                Admin
              </NavLink>
            )}
          </div>

          {/* Right side - User menu */}
          <div className="flex items-center space-x-4">
            {/* Connection status */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50">
              <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span className="text-xs font-medium text-slate-600">{isConnected ? 'Connected' : 'Offline'}</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationMenuOpen((open) => !open)}
                className="relative rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationMenuOpen}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-600 px-1 text-center text-xs font-semibold leading-5 text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {notificationMenuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <h2 className="text-sm font-semibold text-gray-900">Security notifications</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationMenuOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet.</p>
                    ) : notifications.map((notification) => (
                      <div
                        key={notification._id}
                        className={`border-b border-gray-100 px-4 py-3 ${notification.isRead ? 'bg-white' : 'bg-blue-50/70'}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (!notification.isRead) markNotificationRead(notification._id);
                              setNotificationMenuOpen(false);
                              navigate('/notifications');
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block text-sm font-medium text-gray-900">{notification.title}</span>
                            <span className="mt-1 block line-clamp-2 text-xs text-gray-600">{notification.message}</span>
                            <span className="mt-2 block text-[11px] text-gray-400">
                              {new Date(notification.createdAt).toLocaleString()}
                            </span>
                          </button>
                          {!notification.isRead && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(notification._id)}
                              className="rounded p-1 text-blue-700 hover:bg-blue-100"
                              aria-label="Mark notification as read"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            {/* User dropdown */}
            <div className="relative">
              <button
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-label="User menu"
              >
                <Avatar name={user?.name} profilePicture={user?.profilePicture} size="sm" />
                <span className="hidden sm:block text-sm font-medium text-gray-700">
                  {user?.name || 'User'}
                </span>
                <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-50">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center space-x-3">
                    <Avatar name={user?.name} profilePicture={user?.profilePicture} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <span className="text-xs text-gray-500">{isConnected ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>
                  <NavLink
                    to="/profile"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <User className="w-4 h-4 mr-3" />
                    Profile
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setSupportModalOpen(true);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <MessageSquareText className="w-4 h-4 mr-3" />
                    Help / Support
                  </button>
                  {user?.role === 'admin' && (
                    <NavLink
                      to="/admin/dashboard"
                      className="flex items-center px-4 py-2 text-sm text-violet-700 hover:bg-violet-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <Shield className="w-4 h-4 mr-3" />
                      Admin Panel
                    </NavLink>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-50"
                  >
                    <LogOut className="w-4 h-4 mr-3" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="flex flex-col space-y-1">
              <NavLink 
                to="/dashboard" 
                className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </NavLink>
              <NavLink 
                to="/files" 
                className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(false)}
              >
                Files
              </NavLink>
              <NavLink 
                to="/profile" 
                className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(false)}
              >
                Profile
              </NavLink>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSupportModalOpen(true);
                }}
                className="px-3 py-2 rounded-lg text-left text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
              >
                Help / Support
              </button>
              {user?.role === 'admin' && (
                <NavLink 
                  to="/admin/dashboard" 
                  className="px-3 py-2 rounded-lg text-sm font-medium text-violet-700 hover:bg-violet-50 flex items-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Admin Panel
                </NavLink>
              )}
              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 text-left"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
    <SupportTicketModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </>
  );
};

export default Navbar;