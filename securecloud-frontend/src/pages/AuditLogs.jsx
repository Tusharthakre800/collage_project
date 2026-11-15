import { useState, useEffect } from 'react';
import {
  Activity,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Download,
  Calendar,
  User,
  Shield,
  Database,
  ArrowUp,
  ArrowDown,
  MoreVertical,
  Eye,
} from 'lucide-react';
import { adminAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    action: '',
    userId: '',
    adminId: '',
    startDate: '',
    endDate: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      });
      Array.from(params.keys()).forEach(key => {
        if (!params.get(key)) params.delete(key);
      });
      
      const response = await adminAPI.getAuditLogs(params.toString());
      setLogs(response.data.data.logs);
      setPagination(prev => ({
        ...prev,
        total: response.data.data.pagination.total,
        totalPages: response.data.data.pagination.totalPages,
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [pagination.page, filters]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getActionBadge = (action) => {
    const badges = {
      storage_increase: { label: 'Storage Increased', color: 'bg-emerald-100 text-emerald-700', icon: ArrowUp },
      storage_decrease: { label: 'Storage Decreased', color: 'bg-rose-100 text-rose-700', icon: ArrowDown },
      user_block: { label: 'User Blocked', color: 'bg-rose-100 text-rose-700', icon: Shield },
      user_unblock: { label: 'User Unblocked', color: 'bg-emerald-100 text-emerald-700', icon: Shield },
      role_change: { label: 'Role Changed', color: 'bg-violet-100 text-violet-700', icon: User },
    };
    const badge = badges[action] || { label: action, color: 'bg-slate-100 text-slate-700', icon: Activity };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${badge.color}`}>
        <badge.icon className="h-3 w-3" />
        {badge.label}
      </span>
    );
  };

  const formatBytes = (bytes) => {
    if (bytes === 0 || bytes === undefined || bytes === null) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleViewDetails = (log) => {
    setSelectedLog(log);
    setShowDetails(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="text-slate-500 mt-1">Track all administrative actions and storage allocation changes</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary">
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={filters.action}
            onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value, page: 1 }))}
            className="input w-full sm:w-48"
          >
            <option value="">All Actions</option>
            <option value="storage_increase">Storage Increased</option>
            <option value="storage_decrease">Storage Decreased</option>
            <option value="user_block">User Blocked</option>
            <option value="user_unblock">User Unblocked</option>
            <option value="role_change">Role Changed</option>
          </select>
          <div className="relative flex-1 sm:w-64">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              className="input pl-10"
              placeholder="Start date"
            />
          </div>
          <div className="relative flex-1 sm:w-64">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
              className="input pl-10"
              placeholder="End date"
            />
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card overflow-hidden">
        {loading && logs.length === 0 ? (
          <div className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto mb-4" />
            <p className="text-slate-500">Loading audit logs...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Date & Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Action</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Admin</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Target User</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Details</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Reason</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">IP Address</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length > 0 ? (
                    logs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-4 text-sm text-slate-900 font-mono whitespace-nowrap">
                          {formatDate(log.createdAt)}
                        </td>
                        <td className="px-4 py-4">{getActionBadge(log.action)}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-slate-400" />
                            <div>
                              <p className="font-medium text-slate-900">{log.adminId?.name || 'Unknown'}</p>
                              <p className="text-xs text-slate-500">{log.adminId?.email || ''}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-slate-400" />
                            <div>
                              <p className="font-medium text-slate-900">{log.userId?.name || 'Unknown'}</p>
                              <p className="text-xs text-slate-500">{log.userId?.email || ''}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {log.action === 'storage_increase' || log.action === 'storage_decrease' ? (
                            <div className="text-sm font-mono text-slate-700">
                              <p>Prev: {formatBytes(log.previousAllocation)}</p>
                              <p>New: {formatBytes(log.newAllocation)}</p>
                              {log.metadata?.previousAdditionalStorage !== undefined && (
                                <p>Additional: {formatBytes(log.metadata.previousAdditionalStorage)} → {formatBytes(log.metadata.newAdditionalStorage)}</p>
                              )}
                            </div>
                          ) : log.action === 'role_change' ? (
                            <div className="text-sm text-slate-700">
                              {log.metadata?.previousRole} → {log.metadata?.newRole}
                            </div>
                          ) : (
                            <span className="text-sm text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-slate-600 truncate max-w-xs">{log.reason || 'No reason provided'}</p>
                        </td>
                        <td className="px-4 py-4 text-sm font-mono text-slate-500">
                          {log.ipAddress || 'Unknown'}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleViewDetails(log)}
                            className="btn-secondary text-sm"
                          >
                            <Eye className="h-4 w-4 mr-1" /> Details
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <Activity className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500">No audit logs found</p>
                        <p className="text-sm text-slate-400 mt-1">Try adjusting your filters</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} logs
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1 || loading}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-3 py-1 text-sm font-medium text-slate-700">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.totalPages || loading}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Log Details Modal */}
      {showDetails && selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowDetails(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Audit Log Details</h2>
              <button onClick={() => setShowDetails(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50">
                <div>
                  <p className="text-xs text-slate-500">Action</p>
                  <p className="font-semibold text-slate-900">{getActionBadge(selectedLog.action)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Timestamp</p>
                  <p className="font-semibold text-slate-900 font-mono">{formatDate(selectedLog.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Admin</p>
                  <p className="font-semibold text-slate-900">{selectedLog.adminId?.name || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Admin Email</p>
                  <p className="font-semibold text-slate-900">{selectedLog.adminId?.email || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Target User</p>
                  <p className="font-semibold text-slate-900">{selectedLog.userId?.name || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Target Email</p>
                  <p className="font-semibold text-slate-900">{selectedLog.userId?.email || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">IP Address</p>
                  <p className="font-semibold text-slate-900 font-mono">{selectedLog.ipAddress || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">User Agent</p>
                  <p className="font-semibold text-slate-900 text-xs truncate">{selectedLog.userAgent || 'Unknown'}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Reason</p>
                <p className="text-sm text-slate-700 p-4 rounded-lg bg-slate-50">{selectedLog.reason || 'No reason provided'}</p>
              </div>

              {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 mb-1">Metadata</p>
                  <pre className="text-xs text-slate-700 p-4 rounded-lg bg-slate-50 overflow-x-auto">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogs;