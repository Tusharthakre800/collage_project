import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  UserCheck,
  UserX,
  UserCog,
  Database,
  Shield,
  Eye,
  Mail,
  Calendar,
  Crown,
  AlertCircle,
  CheckCircle,
  Loader2,
  Download,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const UserManagement = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    role: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
      });
      // Remove empty filters
      Array.from(params.keys()).forEach(key => {
        if (!params.get(key)) params.delete(key);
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

  useEffect(() => {
    fetchUsers();
  }, [pagination.page, filters]);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy) => {
    setFilters(prev => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'desc' ? 'asc' : 'desc',
    }));
  };

  const handleBlockUser = async (userId, isBlocked, blockReason = '') => {
    setActionLoading(userId);
    try {
      await adminAPI.updateUserStatus(userId, { isBlocked: !isBlocked, blockReason });
      toast.success(`User ${!isBlocked ? 'blocked' : 'unblocked'} successfully`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    setActionLoading(userId);
    try {
      await adminAPI.updateUserRole(userId, { role: newRole });
      toast.success(`User role updated to ${newRole}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user role');
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewDetails = async (user) => {
    setSelectedUser(user);
    setShowDetails(true);
  };

  const getStatusBadge = (user) => {
    if (user.isBlocked) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700"><AlertCircle className="h-3 w-3" /> Blocked</span>;
    }
    if (!user.isActive) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">Inactive</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700"><CheckCircle className="h-3 w-3" /> Active</span>;
  };

  const getRoleBadge = (role) => {
    if (role === 'superadmin') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700"><Shield className="h-3 w-3" /> Super Admin</span>;
    }
    if (role === 'admin') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-700"><Crown className="h-3 w-3" /> Admin</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">User</span>;
  };

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'storage', label: 'Storage', sortable: false },
    { key: 'lastLogin', label: 'Last Login', sortable: true },
    { key: 'createdAt', label: 'Joined', sortable: true },
    { key: 'actions', label: 'Actions', sortable: false },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-500 mt-1">Manage user accounts, roles, and access</p>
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
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="input w-full sm:w-40"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
          <select
            value={filters.role}
            onChange={(e) => handleFilterChange('role', e.target.value)}
            className="input w-full sm:w-40"
          >
            <option value="">All Roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="superadmin">Super Admin</option>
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
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider ${col.sortable ? 'cursor-pointer hover:text-violet-600' : ''}`}
                        onClick={() => col.sortable && handleSort(col.key)}
                      >
                        <div className="flex items-center gap-1">
                          {col.label}
                          {col.sortable && filters.sortBy === col.key && (
                            filters.sortOrder === 'desc' ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.length > 0 ? (
                    users.map((u) => (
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
                          <Mail className="h-4 w-4 text-slate-400 inline mr-1" />
                          {u.email}
                        </td>
                        <td className="px-4 py-4">{getRoleBadge(u.role)}</td>
                        <td className="px-4 py-4">{getStatusBadge(u)}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Database className="h-4 w-4 text-slate-400" />
                            <div className="text-sm">
                              <p className="font-medium text-slate-900">{formatBytes(u.storageUsed)} / {formatBytes(u.storageLimit)}</p>
                              <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500"
                                  style={{ width: `${u.storageUsagePercent}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-500">
                          <Calendar className="h-4 w-4 inline mr-1" />
                          {formatDate(u.lastLogin)}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-500">
                          <Calendar className="h-4 w-4 inline mr-1" />
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleViewDetails(u)}
                              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-violet-600 transition-colors"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <div className="relative">
                              <button
                                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                                title="More actions"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                              <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-10 hidden group-hover:block">
                                <button
                                  onClick={() => handleBlockUser(u._id, u.isBlocked)}
                                  disabled={actionLoading === u._id || u._id === user._id}
                                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  {u.isBlocked ? <UserCheck className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                                  {u.isBlocked ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  onClick={() => handleRoleChange(u._id, u.role === 'superadmin' ? 'admin' : u.role === 'admin' ? 'user' : 'admin')}
                                  disabled={actionLoading === u._id || u._id === user._id || u.role === 'superadmin'}
                                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <UserCog className="h-4 w-4" />
                                  {u.role === 'superadmin' ? 'Super Admin' : u.role === 'admin' ? 'Make User' : 'Make Admin'}
                                </button>
                                <button
                                  onClick={() => handleViewDetails(u)}
                                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Eye className="h-4 w-4" />
                                  View Details
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={columns.length} className="px-4 py-12 text-center">
                        <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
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

      {/* User Details Modal */}
      {showDetails && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowDetails(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">User Details</h2>
              <button onClick={() => setShowDetails(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-slate-900 mb-4">Basic Information</h3>
                  <dl className="space-y-3">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Name</dt>
                      <dd className="font-medium text-slate-900">{selectedUser.name}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="font-medium text-slate-900">{selectedUser.email}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Role</dt>
                      <dd className="font-medium text-slate-900">{getRoleBadge(selectedUser.role)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Status</dt>
                      <dd className="font-medium text-slate-900">{getStatusBadge(selectedUser)}</dd>
                    </div>
                  </dl>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-4">Storage</h3>
                  <dl className="space-y-3">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Total Allocated</dt>
                      <dd className="font-medium text-slate-900">{formatBytes(selectedUser.storageLimit)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Used</dt>
                      <dd className="font-medium text-slate-900">{formatBytes(selectedUser.storageUsed)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Available</dt>
                      <dd className="font-medium text-slate-900">{formatBytes(selectedUser.availableStorage)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Usage</dt>
                      <dd className="font-medium text-slate-900">{selectedUser.storageUsagePercent}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Additional Storage</dt>
                      <dd className="font-medium text-slate-900">{formatBytes(selectedUser.additionalStorage || 0)}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="text-sm text-slate-500">Member Since</p>
                  <p className="font-medium text-slate-900 mt-1">{formatDate(selectedUser.createdAt)}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="text-sm text-slate-500">Last Login</p>
                  <p className="font-medium text-slate-900 mt-1">{formatDate(selectedUser.lastLogin)}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="text-sm text-slate-500">Last Seen</p>
                  <p className="font-medium text-slate-900 mt-1">{formatDate(selectedUser.lastSeen)}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="text-sm text-slate-500">Active Sessions</p>
                  <p className="font-medium text-slate-900 mt-1">{selectedUser.activeSessionCount || 0}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
                <button
                  onClick={() => handleBlockUser(selectedUser._id, selectedUser.isBlocked)}
                  disabled={actionLoading === selectedUser._id || selectedUser._id === user._id}
                  className={`btn-secondary ${selectedUser.isBlocked ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-rose-100 text-rose-700 hover:bg-rose-200'}`}
                >
                  {selectedUser.isBlocked ? <UserCheck className="h-4 w-4 mr-2" /> : <UserX className="h-4 w-4 mr-2" />}
                  {selectedUser.isBlocked ? 'Unblock User' : 'Block User'}
                </button>
                <button
                  onClick={() => handleRoleChange(selectedUser._id, selectedUser.role === 'superadmin' ? 'admin' : selectedUser.role === 'admin' ? 'user' : 'admin')}
                  disabled={actionLoading === selectedUser._id || selectedUser._id === user._id || selectedUser.role === 'superadmin'}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <UserCog className="h-4 w-4 mr-2" />
                  {selectedUser.role === 'superadmin' ? 'Super Admin' : selectedUser.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;