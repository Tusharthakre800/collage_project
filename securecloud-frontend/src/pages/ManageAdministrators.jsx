import { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  RotateCcw,
  Eye,
  MoreVertical,
  AlertCircle,
  CheckCircle,
  Mail,
  Calendar,
  Key,
  Send,
  X,
  Download,
} from 'lucide-react';
import { adminAPI, superAdminAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const ManageAdministrators = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [createForm, setCreateForm] = useState({ name: '', email: '', sendEmail: true });
  const [createLoading, setCreateLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [tempPassword, setTempPassword] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-dropdown]')) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (adminId) => {
    setOpenDropdownId(prev => prev === adminId ? null : adminId);
  };

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        ...(filters.status && { status: filters.status }),
      });
      
      const response = await superAdminAPI.getAdmins(params.toString());
      setAdmins(response.data.data.admins);
      setPagination(prev => ({
        ...prev,
        total: response.data.data.pagination.total,
        totalPages: response.data.data.pagination.totalPages,
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load administrators');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, [pagination.page, filters]);

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.email.trim()) {
      toast.error('Name and email are required');
      return;
    }

    setCreateLoading(true);
    try {
      const response = await superAdminAPI.createAdmin({
        name: createForm.name.trim(),
        email: createForm.email.trim().toLowerCase(),
        sendEmail: createForm.sendEmail,
      });
      
      setTempPassword(response.data.data.tempPassword);
      toast.success('Administrator created successfully');
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', sendEmail: true });
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create administrator');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleBlockAdmin = async (adminId, isBlocked) => {
    setActionLoading(adminId);
    try {
      await superAdminAPI.updateAdminStatus(adminId, { isBlocked: !isBlocked });
      toast.success(`Administrator ${!isBlocked ? 'blocked' : 'unblocked'} successfully`);
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update administrator status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleActivateAdmin = async (adminId, isActive) => {
    setActionLoading(adminId);
    try {
      await superAdminAPI.updateAdminStatus(adminId, { isActive: !isActive });
      toast.success(`Administrator ${!isActive ? 'activated' : 'deactivated'} successfully`);
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update administrator status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetPassword = async (adminId) => {
    setSelectedAdmin(adminId);
    setShowResetPasswordModal(true);
  };

  const handleConfirmResetPassword = async () => {
    if (!selectedAdmin) return;
    setActionLoading(selectedAdmin);
    try {
      const response = await superAdminAPI.resetAdminPassword(selectedAdmin);
      setTempPassword(response.data.data.tempPassword);
      toast.success('Administrator password reset successfully');
      setShowResetPasswordModal(false);
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (!window.confirm('Are you sure you want to delete this administrator? This action cannot be undone.')) {
      return;
    }
    
    setActionLoading(adminId);
    try {
      await superAdminAPI.deleteAdmin(adminId);
      toast.success('Administrator deleted successfully');
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete administrator');
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewDetails = async (admin) => {
    setSelectedAdmin(admin);
  };

  const getStatusBadge = (admin) => {
    if (admin.isBlocked) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700"><AlertCircle className="h-3 w-3" /> Blocked</span>;
    }
    if (!admin.isActive) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">Inactive</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700"><CheckCircle className="h-3 w-3" /> Active</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Administrators</h1>
          <p className="text-slate-500 mt-1">Create, manage, and monitor administrator accounts</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">
          <UserPlus className="h-4 w-4 mr-2" /> Add Administrator
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-slate-500">Total Admins</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{admins.length + (pagination.total - admins.length)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Active</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{admins.filter(a => a.isActive && !a.isBlocked).length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Blocked</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{admins.filter(a => a.isBlocked).length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Inactive</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{admins.filter(a => !a.isActive && !a.isBlocked).length}</p>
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
            <option value="inactive">Inactive</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
      </div>

      {/* Admins Table */}
      <div className="card overflow-hidden">
        {loading && admins.length === 0 ? (
          <div className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto mb-4" />
            <p className="text-slate-500">Loading administrators...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto overflow-y-visible relative">
              <table className="w-full min-w-[800px]">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Administrator</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Created By</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Created</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Must Change Password</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admins.length > 0 ? (
                    admins.map((admin) => (
                      <tr key={admin._id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-bold">
                              <ShieldCheck className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{admin.name}</p>
                              <p className="text-sm text-slate-500">{admin.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">{getStatusBadge(admin)}</td>
                        <td className="px-4 py-4 text-sm text-slate-500">
                          <p className="font-medium text-slate-900">{admin.createdByName}</p>
                          <p className="text-xs text-slate-400">{admin.createdByEmail}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-500">
                          <Calendar className="h-4 w-4 inline mr-1" />
                          {formatDate(admin.createdAt)}
                        </td>
                        <td className="px-4 py-4">
                          {admin.mustChangePassword ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                              <Key className="h-3 w-3" /> Yes
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                              <CheckCircle className="h-3 w-3" /> No
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2" data-dropdown>
                            <div className="relative">
                              <button
                                onClick={() => toggleDropdown(admin._id)}
                                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                                aria-label="More actions"
                                aria-expanded={openDropdownId === admin._id}
                                aria-haspopup="true"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                              {openDropdownId === admin._id && (
                                <div className="absolute right-0 top-full mt-1 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-20 animate-fade-in">
                                  <button
                                    onClick={() => { handleViewDetails(admin); setOpenDropdownId(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap"
                                  >
                                    <Eye className="h-4 w-4 flex-shrink-0" />
                                    View Details
                                  </button>
                                  <button
                                    onClick={() => { handleBlockAdmin(admin._id, admin.isBlocked); setOpenDropdownId(null); }}
                                    disabled={actionLoading === admin._id}
                                    className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap ${
                                      admin.isBlocked ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {admin.isBlocked ? <ShieldOff className="h-4 w-4 flex-shrink-0" /> : <Shield className="h-4 w-4 flex-shrink-0" />}
                                    {admin.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    onClick={() => { handleActivateAdmin(admin._id, admin.isActive); setOpenDropdownId(null); }}
                                    disabled={actionLoading === admin._id || admin.isBlocked}
                                    className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap ${
                                      admin.isActive ? 'text-amber-700' : 'text-emerald-700'
                                    }`}
                                  >
                                    {admin.isActive ? <RotateCcw className="h-4 w-4 flex-shrink-0" /> : <CheckCircle className="h-4 w-4 flex-shrink-0" />}
                                    {admin.isActive ? 'Deactivate' : 'Activate'}
                                  </button>
                                  <button
                                    onClick={() => { handleResetPassword(admin._id); setOpenDropdownId(null); }}
                                    disabled={actionLoading === admin._id}
                                    className="w-full px-3 py-2 text-left text-sm text-violet-700 hover:bg-violet-50 flex items-center gap-2 whitespace-nowrap"
                                  >
                                    <Key className="h-4 w-4 flex-shrink-0" />
                                    Reset Password
                                  </button>
                                  <hr className="my-1 border-slate-200" />
                                  <button
                                    onClick={() => { handleDeleteAdmin(admin._id); setOpenDropdownId(null); }}
                                    disabled={actionLoading === admin._id}
                                    className="w-full px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50 flex items-center gap-2 whitespace-nowrap"
                                  >
                                    <Trash2 className="h-4 w-4 flex-shrink-0" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <Shield className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500">No administrators found</p>
                        <p className="text-sm text-slate-400 mt-1">Click "Add Administrator" to create the first one</p>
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
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} admins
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

      {/* Create Admin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Create New Administrator</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Full Name</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="John Doe"
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="admin@company.com"
                  className="input"
                  required
                />
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="sendEmail"
                  checked={createForm.sendEmail}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, sendEmail: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                <label htmlFor="sendEmail" className="text-sm text-slate-700">
                  Send credentials via email
                </label>
              </div>
              <p className="text-xs text-slate-500">
                A secure temporary password will be generated. The administrator must change it on first login.
              </p>
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={createLoading} className="flex-1 btn-primary">
                  {createLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    'Create Administrator'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Temp Password Display Modal */}
      {tempPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setTempPassword('')}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-900">Temporary Password Generated</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-sm font-medium text-amber-800 mb-2">Save this password now - it will not be shown again!</p>
                <div className="font-mono text-lg text-slate-900 bg-white p-3 rounded-lg border border-slate-200 break-all">
                  {tempPassword}
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(tempPassword);
                    toast.success('Copied to clipboard');
                  }}
                  className="flex-1 btn-secondary"
                >
                  Copy to Clipboard
                </button>
                <button onClick={() => setTempPassword('')} className="flex-1 btn-primary">
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowResetPasswordModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Reset Administrator Password</h2>
              <button onClick={() => setShowResetPasswordModal(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-slate-600">
                Are you sure you want to reset the password for <strong>{selectedAdmin?.name}</strong>?
                A new temporary password will be generated and the administrator must change it on next login.
              </p>
              <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
                This will revoke all active sessions for this administrator.
              </p>
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button onClick={() => setShowResetPasswordModal(false)} className="flex-1 btn-secondary">
                  Cancel
                </button>
                <button
                  onClick={handleConfirmResetPassword}
                  disabled={actionLoading === selectedAdmin}
                  className="flex-1 btn-primary bg-rose-600 hover:bg-rose-700"
                >
                  {actionLoading === selectedAdmin ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Resetting...
                    </>
                  ) : (
                    'Reset Password'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAdministrators;