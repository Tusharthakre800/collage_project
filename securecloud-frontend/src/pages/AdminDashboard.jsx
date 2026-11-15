import { useState, useEffect } from 'react';
import {
  Users,
  Database,
  FileText,
  TrendingUp,
  Shield,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ExternalLink,
  MessageSquareText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const AdminDashboard = () => {
  const { user, refreshProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [supportTickets, setSupportTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('24h');

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getDashboardStats();
      setStats(response.data.data);
      setError(null);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to load dashboard statistics';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupportTickets = async () => {
    try {
      const response = await adminAPI.getSupportTickets();
      setSupportTickets(response.data.data.tickets || []);
    } catch (err) {
      console.error('Failed to load support tickets:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchSupportTickets();
  }, []);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getTrendIcon = (value) => value >= 0 ? ArrowUpRight : ArrowDownRight;
  const getTrendColor = (value) => value >= 0 ? 'text-emerald-600' : 'text-rose-600';

  const handleSupportStatusUpdate = async (ticketId, status) => {
    try {
      await adminAPI.updateSupportTicketStatus(ticketId, { status });
      toast.success('Ticket status updated');
      fetchSupportTickets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update ticket status');
    }
  };

  const handleSupportReply = async (ticketId, reply) => {
    if (!reply?.trim()) {
      toast.error('Please provide a reply before sending.');
      return;
    }

    try {
      await adminAPI.replyToSupportTicket(ticketId, { adminReply: reply });
      toast.success('Reply sent to user');
      fetchSupportTickets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reply to support ticket');
    }
  };

  const handleStorageDecision = async (ticketId, action) => {
    const reply = window.prompt(action === 'approve' ? 'Add a note for the approved storage request:' : 'Add a note for the rejected storage request:');
    if (reply === null) return;

    try {
      await adminAPI.handleSupportStorageDecision(ticketId, { action, adminReply: reply || undefined });
      toast.success(action === 'approve' ? 'Storage request approved' : 'Storage request rejected');
      fetchSupportTickets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process storage request');
    }
  };

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.users?.total || 0,
      icon: Users,
      color: 'bg-blue-500',
      trend: '+12%',
      trendLabel: 'vs last month',
    },
    {
      label: 'Active Users',
      value: stats?.users?.active || 0,
      icon: Users,
      color: 'bg-emerald-500',
      trend: '+8%',
      trendLabel: 'vs last month',
    },
    {
      label: 'Blocked Users',
      value: stats?.users?.blocked || 0,
      icon: Shield,
      color: 'bg-rose-500',
      trend: '-2%',
      trendLabel: 'vs last month',
    },
    {
      label: 'Total Storage Used',
      value: formatBytes(stats?.storage?.totalUsed || 0),
      icon: Database,
      color: 'bg-indigo-500',
      trend: `${stats?.storage?.usagePercent || 0}% used`,
      trendLabel: 'of allocated',
    },
    {
      label: 'Total Files',
      value: formatNumber(stats?.files?.total || 0),
      icon: FileText,
      color: 'bg-amber-500',
      trend: `+${stats?.files?.uploads?.last24h || 0} today`,
      trendLabel: 'uploads (24h)',
    },
    {
      label: 'Total Downloads',
      value: formatNumber(stats?.files?.totalDownloads || 0),
      icon: TrendingUp,
      color: 'bg-cyan-500',
      trend: `${stats?.files?.uploads?.last7d || 0} uploads (7d)`,
      trendLabel: 'weekly uploads',
    },
    {
      label: 'Security Events',
      value: stats?.security?.events || 0,
      icon: Activity,
      color: 'bg-orange-500',
      trend: 'No alerts',
      trendLabel: 'All clear',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-slate-500 mt-1">Overview of your SecureCloud system</p>
          </div>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Refresh
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card text-center py-12">
        <Activity className="h-12 w-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Failed to Load Dashboard</h2>
        <p className="text-slate-500 mb-4">{error}</p>
        <button onClick={fetchStats} className="btn-primary">
          <RefreshCw className="h-4 w-4 mr-2" /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 mt-1">Overview of your SecureCloud system</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input py-2 px-3 text-sm"
          >
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <button onClick={fetchStats} disabled={loading} className="btn-secondary">
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => {
          const trendValue = card.trend?.startsWith('+') || card.trend === 'Live' ? 1 : -1;
          const TrendIcon = getTrendIcon(trendValue);
          const trendColor = getTrendColor(trendValue);
          return (
            <div key={index} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">{card.label}</p>
                  <p className="text-2xl font-bold text-slate-900">{card.value}</p>
                </div>
                <div className={`p-3 rounded-xl ${card.color}/10`}>
                  <card.icon className={`h-6 w-6 ${card.color}`} />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <TrendIcon className={`h-4 w-4 ${trendColor}`} />
                <span className={`text-sm font-medium ${trendColor}`}>
                  {card.trend}
                </span>
                <span className="text-sm text-slate-500">{card.trendLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts/Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Storage Breakdown */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900">Storage Allocation</h2>
          </div>
          <div className="space-y-4">
            {stats?.storage?.byTier?.map((tier, i) => (
              <div key={i}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">
                    {tier._id === 'base_300mb' ? 'Base 300 MB' : 'With Additional Storage'}
                  </span>
                  <span className="text-slate-500">{tier.count} users</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                    style={{ width: `${tier.totalAllocated > 0 ? (tier.totalUsed / tier.totalAllocated) * 100 : 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>Used: {formatBytes(tier.totalUsed)}</span>
                  <span>Allocated: {formatBytes(tier.totalAllocated)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900">Recent Admin Activity</h2>
          </div>
          <div className="h-[28rem] space-y-3 overflow-y-auto pr-2">
            {stats?.adminActivity?.length > 0 ? (
              stats.adminActivity.map((activity, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {activity.adminId?.name || 'Unknown Admin'} {activity.action.replace('_', ' ')}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{activity.reason}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(activity.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Activity className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>No recent admin activity</p>
              </div>
            )}
          </div>
        </div>

        {/* File Statistics */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">File Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-sm text-slate-500">Total Files</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatNumber(stats?.files?.total || 0)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-sm text-slate-500">Total Size</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatBytes(stats?.files?.totalSize || 0)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-sm text-slate-500">Total Downloads</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatNumber(stats?.files?.totalDownloads || 0)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-sm text-slate-500">Avg File Size</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats?.files?.total > 0 ? formatBytes((stats?.files?.totalSize || 0) / stats?.files?.total) : '0 B'}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-sm text-emerald-700">Uploads (24h)</p>
              <p className="text-3xl font-bold text-emerald-900 mt-1">{stats?.files?.uploads?.last24h || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <p className="text-sm text-blue-700">Uploads (7d)</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">{stats?.files?.uploads?.last7d || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-violet-50 border border-violet-100">
              <p className="text-sm text-violet-700">Uploads (30d)</p>
              <p className="text-3xl font-bold text-violet-900 mt-1">{stats?.files?.uploads?.last30d || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <a href="/admin/users" className="btn-secondary">
            <Users className="h-4 w-4 mr-2" /> Manage Users
          </a>
          <a href="/admin/storage" className="btn-secondary">
            <Database className="h-4 w-4 mr-2" /> Storage Management
          </a>
          <a href="/admin/audit-logs" className="btn-secondary">
            <Activity className="h-4 w-4 mr-2" /> View Audit Logs
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;