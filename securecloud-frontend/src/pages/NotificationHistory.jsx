import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationsAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';

const severityStyles = {
  info: 'border-blue-200 bg-blue-50 text-blue-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  critical: 'border-rose-200 bg-rose-50 text-rose-700',
};

const NotificationHistory = () => {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await notificationsAPI.list(50);
      setNotifications(response.data.data.notifications);
      setUnreadCount(response.data.data.unreadCount);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load notification history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleNewNotification = (notification) => {
      setNotifications((current) => [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 50));
      setUnreadCount((count) => count + (notification.isRead ? 0 : 1));
    };
    socket.on('notification:new', handleNewNotification);
    return () => socket.off('notification:new', handleNewNotification);
  }, [socket]);

  const markAsRead = async (id) => {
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

  const markAllAsRead = async () => {
    setSaving(true);
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event('securecloud:notifications-changed'));
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update notifications');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-white/10 p-3"><ShieldAlert className="h-7 w-7" /></div>
          <div>
            <h1 className="text-2xl font-bold">Notification History</h1>
            <p className="mt-1 text-sm text-blue-100">Security alerts and important account updates</p>
          </div>
        </div>
        <button
          type="button"
          onClick={markAllAsRead}
          disabled={saving || unreadCount === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          Mark All as Read
        </button>
      </header>

      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Bell className="h-5 w-5 text-blue-700" />
          <span className="font-medium text-gray-800">All notifications</span>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-800">
          {unreadCount} unread
        </span>
      </div>

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Bell className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 font-medium text-gray-700">You are all caught up</p>
          <p className="mt-1 text-sm text-gray-500">New security alerts will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              key={notification._id}
              className={`rounded-xl border p-5 shadow-sm ${notification.isRead ? 'border-gray-200 bg-white' : 'border-blue-200 bg-blue-50/40'}`}
            >
              <div className="flex items-start gap-4">
                <span className={`mt-0.5 rounded-lg border px-2.5 py-1 text-xs font-semibold uppercase ${severityStyles[notification.severity] || severityStyles.info}`}>
                  {notification.severity}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold text-gray-900">{notification.title}</h2>
                    <span className="text-xs text-gray-500">{new Date(notification.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">{notification.message}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className={`text-xs font-medium ${notification.isRead ? 'text-gray-500' : 'text-blue-700'}`}>
                      {notification.isRead ? 'Read' : 'Unread'}
                    </span>
                    {!notification.isRead && (
                      <button
                        type="button"
                        onClick={() => markAsRead(notification._id)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationHistory;
