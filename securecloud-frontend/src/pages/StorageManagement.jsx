import { useState, useEffect } from 'react';
import {
  Users,
  Database,
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  AlertCircle,
  CheckCircle,
  Info,
  Settings,
  Download,
  BarChart3,
} from 'lucide-react';
import { adminAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const STORAGE_CONSTANTS = {
  BASE_STORAGE: 300 * 1024 * 1024, // 300 MB
  MAX_ADDITIONAL: 200 * 1024 * 1024, // 200 MB
  MAX_TOTAL: 500 * 1024 * 1024, // 500 MB
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatMB = (bytes) => {
  return Math.round(bytes / (1024 * 1024));
};

const parseMB = (mb) => {
  return parseInt(mb) * 1024 * 1024;
};

const StorageManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    search: '',
    storageTier: '', // 'base' or 'additional'
    sortBy: 'storageLimit',
    sortOrder: 'desc',
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [newAdditionalStorage, setNewAdditionalStorage] = useState('');
  const [allocationReason, setAllocationReason] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [stats, setStats] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      
      const response = await adminAPI.getUsers(params.toString());
      setUsers(response.data.data.users);
      setPagination(prev => ({
        ...prev,
        total: response.data.data.pagination.total,
        totalPages: response.data.data.pagination.totalPages,
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await adminAPI.getDashboardStats();
      setStats(response.data.data);
    } catch (err) {
      console.error('Failed to load storage stats:', err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [pagination.page, filters.search, filters.sortBy, filters.sortOrder]);

  const handleOpenAllocation = (user) => {
    setSelectedUser(user);
    setNewAdditionalStorage(formatMB(user.additionalStorage || 0));
    setAllocationReason('');
    setShowAllocationModal(true);
  };

  const handleAllocationSubmit = async () => {
    if (!selectedUser) return;
    
    const additionalMB = parseInt(newAdditionalStorage);
    if (isNaN(additionalMB) || additionalMB < 0 || additionalMB > 200) {
      toast.error('Additional storage must be between 0 and 200 MB');
      return;
    }

    setActionLoading(selectedUser._id);
    try {
      const response = await adminAPI.updateUserStorage(selectedUser._id, {
        additionalStorage: parseMB(additionalMB),
        reason: allocationReason,
      });
      toast.success(`Storage allocation updated to ${additionalMB} MB additional`);
      // Immediately update the local state with the response data for instant UI feedback
      const updatedUserData = response.data.data.user;
      setUsers(prev => prev.map(u => u._id === selectedUser._id ? { ...u, ...updatedUserData } : u));
      setShowAllocationModal(false);
      fetchUsers(); // Also fetch fresh data to ensure sync
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update storage allocation');
    } finally {
      setActionLoading(null);
    }
  };

  const handleQuickAdjust = async (user, delta) => {
    const currentMB = formatMB(user.additionalStorage || 0);
    const newMB = Math.max(0, Math.min(200, currentMB + delta));
    
    if (newMB === currentMB) return;

    setActionLoading(user._id);
    try {
      const response = await adminAPI.updateUserStorage(user._id, {
        additionalStorage: parseMB(newMB),
        reason: `Quick adjust: ${delta > 0 ? '+' : ''}${delta} MB`,
      });
      toast.success(`Storage adjusted to ${newMB} MB additional`);
      // Immediately update the local state with the response data for instant UI feedback
      const updatedUserData = response.data.data.user;
      setUsers(prev => prev.map(u => u._id === user._id ? { ...u, ...updatedUserData } : u));
      fetchUsers(); // Also fetch fresh data to ensure sync
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to adjust storage');
    } finally {
      setActionLoading(null);
    }
  };

  const getStorageTier = (user) => {
    return (user.additionalStorage || 0) > 0 ? 'with-additional' : 'base';
  };

  const getUsageColor = (percent) => {
    if (percent >= 90) return 'bg-rose-500';
    if (percent >= 70) return 'bg-amber-500';
    if (percent >= 50) return 'bg-blue-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Storage Management</h1>
          <p className="text-slate-500 mt-1">Manage user storage allocations (300 MB base + 0-200 MB additional)</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary">
            <Download className="h-4 w-4 mr-2" /> Export Report
          </button>
        </div>
      </div>

      {/* Storage Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Allocated</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats?.storage ? formatBytes(stats.storage.totalAllocated) : 'Loading...'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-100">
              <Database className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
          <div className="mt-4 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${stats?.storage?.usagePercent || 0}%` }}
            />
          </div>
          <p className="text-sm text-slate-500 mt-2">{stats?.storage?.usagePercent || 0}% utilized</p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Used</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats?.storage ? formatBytes(stats.storage.totalUsed) : 'Loading...'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-100">
              <ArrowUpRight className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-2">Across all users</p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Base Storage (300 MB)</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats?.storage?.byTier?.find(t => t._id === 'base_300mb')?.count || 0} users
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-100">
              <Database className="h-6 w-6 text-slate-600" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-2">Standard allocation</p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">With Additional Storage</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats?.storage?.byTier?.find(t => t._id === 'with_additional')?.count || 0} users
              </p>
            </div>
            <div className="p-3 rounded-xl bg-violet-100">
              <Plus className="h-6 w-6 text-violet-600" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-2">Up to 500 MB total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
              className="input pl-10"
            />
          </div>
          <select
            value={filters.storageTier}
            onChange={(e) => setFilters(prev => ({ ...prev, storageTier: e.target.value }))}
            className="input w-full sm:w-48"
          >
            <option value="">All Tiers</option>
            <option value="base">Base 300 MB Only</option>
            <option value="additional">With Additional Storage</option>
          </select>
          <select
            value={`${filters.sortBy},${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(',');
              setFilters(prev => ({ ...prev, sortBy, sortOrder }));
            }}
            className="input w-full sm:w-48"
          >
            <option value="storageLimit,desc">Storage: High to Low</option>
            <option value="storageLimit,asc">Storage: Low to High</option>
            <option value="storageUsed,desc">Used: High to Low</option>
            <option value="storageUsed,asc">Used: Low to High</option>
            <option value="name,asc">Name: A-Z</option>
            <option value="createdAt,desc">Newest First</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        {loading && users.length === 0 ? (
          <div className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto mb-4" />
            <p className="text-slate-500">Loading users...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">User</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Tier</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Base Storage</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Additional</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Limit</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Used</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Available</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Usage</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.length > 0 ? (
                    users
                      .filter(u => {
                        if (filters.storageTier === 'base') return (u.additionalStorage || 0) === 0;
                        if (filters.storageTier === 'additional') return (u.additionalStorage || 0) > 0;
                        return true;
                      })
                      .map((u) => {
                        const usagePercent = u.storageUsagePercent || 0;
                        const tier = getStorageTier(u);
                        return (
                          <tr key={u._id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-bold">
                                  {u.name?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">{u.name}</p>
                                  <p className="text-sm text-slate-500">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${tier === 'with-additional' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-700'}`}>
                                {tier === 'with-additional' ? (
                                  <>
                                    <Plus className="h-3 w-3" /> Enhanced
                                  </>
                                ) : (
                                  <>
                                    <Database className="h-3 w-3" /> Base
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-sm font-mono text-slate-900">
                              {formatBytes(STORAGE_CONSTANTS.BASE_STORAGE)}
                            </td>
                            <td className="px-4 py-4 text-sm font-mono text-slate-900">
                              {formatBytes(u.additionalStorage || 0)}
                            </td>
                            <td className="px-4 py-4 text-sm font-mono font-semibold text-slate-900">
                              {formatBytes(u.storageLimit)}
                            </td>
                            <td className="px-4 py-4 text-sm font-mono text-slate-700">
                              {formatBytes(u.storageUsed)}
                            </td>
                            <td className="px-4 py-4 text-sm font-mono text-emerald-700">
                              {formatBytes(u.availableStorage)}
                            </td>
                            <td className="px-4 py-4">
                              <div className="w-32">
                                <div className="h-2 bg-slate-200 rounded-full overflow-hidden mb-1">
                                  <div
                                    className={`h-full transition-all duration-500 ${getUsageColor(usagePercent)}`}
                                    style={{ width: `${usagePercent}%` }}
                                  />
                                </div>
                                <p className="text-xs font-medium text-slate-600">{usagePercent}%</p>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleQuickAdjust(u, -50)}
                                  disabled={actionLoading === u._id || (u.additionalStorage || 0) === 0}
                                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Decrease by 50 MB"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleOpenAllocation(u)}
                                  disabled={actionLoading === u._id}
                                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-100 text-violet-700 hover:bg-violet-200 transition-colors disabled:opacity-50"
                                >
                                  Set
                                </button>
                                <button
                                  onClick={() => handleQuickAdjust(u, 50)}
                                  disabled={actionLoading === u._id || (u.additionalStorage || 0) >= STORAGE_CONSTANTS.MAX_ADDITIONAL}
                                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Increase by 50 MB"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center">
                        <Database className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500">No users found</p>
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
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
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

      {/* Allocation Modal */}
      {showAllocationModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowAllocationModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Adjust Storage Allocation</h2>
              <button onClick={() => setShowAllocationModal(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="p-4 rounded-xl bg-slate-50">
                <p className="text-sm font-medium text-slate-900">{selectedUser.name}</p>
                <p className="text-sm text-slate-500">{selectedUser.email}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-white">
                    <p className="text-xs text-slate-500">Base</p>
                    <p className="font-semibold text-slate-900">{formatBytes(STORAGE_CONSTANTS.BASE_STORAGE)}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-white">
                    <p className="text-xs text-slate-500">Additional</p>
                    <p className="font-semibold text-violet-600">{formatBytes(selectedUser.additionalStorage || 0)}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-white">
                    <p className="text-xs text-slate-500">Total</p>
                    <p className="font-semibold text-slate-900">{formatBytes(selectedUser.storageLimit)}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Additional Storage (MB)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="200"
                    value={newAdditionalStorage}
                    onChange={(e) => setNewAdditionalStorage(e.target.value)}
                    className="input pl-10 text-center text-lg font-semibold"
                    placeholder="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">MB</span>
                </div>
                <div className="mt-2 flex justify-center gap-2">
                  <button onClick={() => setNewAdditionalStorage(Math.max(0, parseInt(newAdditionalStorage) - 50))} className="btn-secondary text-sm">-50 MB</button>
                  <button onClick={() => setNewAdditionalStorage('0')} className="btn-secondary text-sm">Reset</button>
                  <button onClick={() => setNewAdditionalStorage(Math.min(200, parseInt(newAdditionalStorage) + 50))} className="btn-secondary text-sm">+50 MB</button>
                </div>
                <p className="text-xs text-slate-500 text-center mt-2">Range: 0 - 200 MB (Total: 300 - 500 MB)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Reason (optional)</label>
                <textarea
                  value={allocationReason}
                  onChange={(e) => setAllocationReason(e.target.value)}
                  rows={3}
                  placeholder="e.g., User requested more space for project files..."
                  className="input"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button
                  onClick={() => setShowAllocationModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAllocationSubmit}
                  disabled={actionLoading === selectedUser._id}
                  className="flex-1 btn-primary"
                >
                  {actionLoading === selectedUser._id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    'Update Allocation'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info Banner */}
      <div className="card p-4 bg-violet-50 border-violet-100">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-violet-600 mt-0.5 shrink-0" />
          <div>
            <h3 className="font-semibold text-violet-900">Storage Allocation Rules</h3>
            <ul className="text-sm text-violet-700 mt-2 space-y-1">
              <li>• Every user receives <strong>300 MB base storage</strong> (cannot be reduced)</li>
              <li>• Admins can assign <strong>0-200 MB additional storage</strong> per user</li>
              <li>• Maximum total storage per user: <strong>500 MB</strong></li>
              <li>• Storage cannot be reduced below current usage</li>
              <li>• All allocation changes are logged in audit trail</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StorageManagement;