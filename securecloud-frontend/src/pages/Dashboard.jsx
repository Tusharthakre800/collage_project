
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { filesAPI, supportAPI } from '../services/api';
import {
  Loader2,
  Upload,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Clock,
  HardDrive,
  FolderOpen,
  ShieldCheck,
  ArrowUpRight,
  RefreshCw,
  File,
  LockKeyhole,
  Files,
  ChevronRight,
  AlertCircle,
  UserCog,
  MessageSquareText,
} from 'lucide-react';
import Avatar from '../components/Avatar';
import { formatFileSize } from '../utils/helpers';
import { toast } from 'react-hot-toast';

const Dashboard = () => {
  const { user, isBlocked } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalFiles: 0,
    totalSize: 0,
    recentFiles: [],
    categories: {},
  });

  const [storageUsage, setStorageUsage] = useState({
    storageLimit: 0,
    storageUsed: 0,
    storageRemaining: 0,
    percentageUsed: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [supportTickets, setSupportTickets] = useState([]);
  const [supportTicketsLoading, setSupportTicketsLoading] = useState(true);
  const [supportTicketsError, setSupportTicketsError] = useState('');

  const loadStorageUsage = useCallback(async () => {
    try {
      const response = await filesAPI.getStorageUsage();
      setStorageUsage(response?.data?.data || {});
    } catch (error) {
      console.error('Failed to load storage usage:', error);
    }
  }, []);

  const loadDashboardData = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);

      const response = await filesAPI.list({ limit: 100 });
      const files = response?.data?.data?.files;

      if (!Array.isArray(files)) {
        throw new Error('Invalid files response');
      }

      const totalFiles = files.length;
      const totalSize = files.reduce(
        (sum, file) => sum + (Number(file.size) || 0),
        0
      );

      const recentFiles = [...files]
        .sort(
          (a, b) =>
            new Date(b.uploadDate || b.createdAt || 0) -
            new Date(a.uploadDate || a.createdAt || 0)
        )
        .slice(0, 5);

      const categories = files.reduce((acc, file) => {
        const category = getFileCategory(file.mimeType);
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {});

      setStats({ totalFiles, totalSize, recentFiles, categories });
    } catch (error) {
      console.error('Dashboard loading error:', error);
      toast.error(
        error.response?.data?.message || 'Failed to load dashboard data'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadSupportTickets = useCallback(async () => {
    try {
      setSupportTicketsLoading(true);
      setSupportTicketsError('');
      const response = await supportAPI.getMyTickets();
      const tickets = response.data?.data?.tickets;
      if (!Array.isArray(tickets)) {
        throw new Error('The support tickets response was invalid.');
      }
      setSupportTickets(tickets);
    } catch (error) {
      console.error('Failed to load support tickets:', error);
      setSupportTicketsError(
        error.response?.data?.message || error.message || 'Failed to load support requests.'
      );
    } finally {
      setSupportTicketsLoading(false);
    }
  }, []);

  const refreshDashboard = useCallback(() => {
    loadDashboardData(true);
    loadStorageUsage();
    loadSupportTickets();
  }, [loadDashboardData, loadStorageUsage, loadSupportTickets]);

  useEffect(() => {
    loadDashboardData();
    loadStorageUsage();
    loadSupportTickets();
  }, [loadDashboardData, loadStorageUsage, loadSupportTickets]);

  const handleUploadComplete = () => refreshDashboard();

  const percentage = Math.min(
    Math.max(Number(storageUsage.percentageUsed) || 0, 0),
    100
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-slate-50">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
        <p className="text-sm font-medium text-slate-500">
          Loading your secure dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* Blocked user banner */}
        {isBlocked && (
          <div className="relative flex items-start gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm" role="alert">
            <div className="flex-shrink-0 rounded-lg bg-rose-100 p-2.5 text-rose-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-rose-900">Cloud Storage Access Blocked</h3>
              <p className="mt-1 text-sm text-rose-700">
                Your account has been blocked from using Cloud Storage. You can still view your profile and account information, but you cannot upload, download, or manage files.
              </p>
              <p className="mt-2 text-sm text-rose-700">
                Please contact the administrator for assistance.
              </p>
            </div>
          </div>
        )}

        {/* Welcome banner */}
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-800 p-6 text-white shadow-xl sm:p-8 lg:p-9">
          <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 -z-10 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Your files are encrypted and protected
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Welcome back,{' '}
                <span className="text-violet-300">
                  {user?.name?.trim()?.split(/\s+/)[0] || 'User'}
                </span>
                !
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">
                Everything you need to manage your secure cloud storage, all in one place.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {isBlocked ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white/50 shadow-lg cursor-not-allowed"
                    title="Cloud Storage access is blocked"
                  >
                    <Upload className="h-4 w-4" />
                    Upload a file (Blocked)
                    <LockKeyhole className="h-4 w-4" />
                  </button>
                ) : (
                  <Link
                    to="/files"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50"
                  >
                    <Upload className="h-4 w-4" />
                    Upload a file
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>

           <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur sm:w-fit lg:min-w-[260px]">
  <Avatar
    name={user?.name}
    profilePicture={user?.profilePicture}
    size="xl"
    className="!rounded-full !ring-0 !border-0"
  />

  <div className="min-w-0">
    <p className="text-xs uppercase tracking-wider text-indigo-200">
      Signed in as
    </p>
    <p className="mt-1 truncate text-lg font-semibold">
      {user?.name || 'User'}
    </p>
    <p className="truncate text-xs text-indigo-200/80">
      {user?.email}
    </p>
    <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-emerald-200">
      <span className="h-2 w-2 rounded-full bg-emerald-400" />
      Account protected
    </div>
  </div>
</div>
          </div>
        </section>

        {/* Storage usage */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <HardDrive className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Storage usage</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {formatFileSize(storageUsage.storageUsed || 0)} of{' '}
                  {formatFileSize(storageUsage.storageLimit || 0)} used
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:w-64">
              <div
                className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Storage usage"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="w-12 text-right text-sm font-bold tabular-nums text-slate-700">
                {percentage}%
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StorageMetric label="Total limit" value={formatFileSize(storageUsage.storageLimit || 0)} />
            <StorageMetric label="Used" value={formatFileSize(storageUsage.storageUsed || 0)} valueClass="text-indigo-600" />
            <StorageMetric label="Available" value={formatFileSize(storageUsage.storageRemaining || 0)} valueClass="text-emerald-600" />
            <StorageMetric label="Utilization" value={`${percentage}%`} valueClass="text-violet-600" />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">My Support Requests</h2>
              <p className="text-sm text-slate-500">Track updates and admin responses</p>
            </div>
          </div>

          <div className="h-[28.5rem] overflow-y-auto pr-2">
            {supportTicketsLoading ? (
              <div className="flex h-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading your support requests...
              </div>
            ) : supportTicketsError ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
                <p className="text-sm text-rose-700">{supportTicketsError}</p>
                <button
                  type="button"
                  onClick={loadSupportTickets}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                >
                  Try again
                </button>
              </div>
            ) : supportTickets.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                No support requests yet. Use the Help / Support option in the navbar to submit a request.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {supportTickets.map((ticket) => (
                  <article key={ticket._id} className="h-36 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{ticket.subject}</p>
                        <p className="truncate text-xs text-slate-500">{ticket.category}</p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                        ticket.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' :
                        ticket.status === 'in_progress' ? 'bg-amber-100 text-amber-700' :
                        ticket.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {ticket.status === 'in_progress' ? 'In Progress' : ticket.status === 'rejected' ? 'Rejected' : ticket.status === 'resolved' ? 'Resolved' : 'Open'}
                      </span>
                    </div>
                    {ticket.requestedStorage > 0 && (
                      <p className="mt-1 truncate text-xs font-medium text-violet-700">
                        Requested storage: {ticket.requestedStorage} MB
                      </p>
                    )}
                    {ticket.adminReply ? (
                      <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-sm text-emerald-800">
                        <span className="font-semibold">Admin reply:</span>{' '}
                        <span className="line-clamp-2 break-words">{ticket.adminReply}</span>
                      </div>
                    ) : (
                      <p className="mt-2 truncate text-sm text-slate-500">
                        Awaiting a response from the SecureCloud admin team.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Overview heading */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Storage overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A quick look at your cloud storage activity.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshDashboard}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total files"
            value={stats.totalFiles}
            icon={FileText}
            description="Files in your storage"
            iconClass="bg-indigo-100 text-indigo-700"
          />
          <StatCard
            title="Storage used"
            value={formatFileSize(stats.totalSize)}
            icon={HardDrive}
            description="Combined original file size"
            iconClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Recent uploads"
            value={stats.recentFiles.length}
            icon={Clock}
            description="Latest 5 files"
            iconClass="bg-violet-100 text-violet-700"
          />
          <StatCard
            title="Categories"
            value={Object.keys(stats.categories).length}
            icon={FolderOpen}
            description="File types stored"
            iconClass="bg-amber-100 text-amber-700"
          />
        </section>

        {/* Recent files and categories */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">Recent uploads</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your latest files in SecureCloud
                </p>
              </div>
              {isBlocked ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1 text-sm font-semibold text-slate-400 cursor-not-allowed"
                  title="Cloud Storage access is blocked"
                >
                  View all <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  to="/files"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:text-violet-900"
                >
                  View all <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {stats.recentFiles.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {stats.recentFiles.map((file) => (
                  <div
                    key={file._id || file.id || file.objectName}
                    className="flex items-center gap-3 px-5 py-4 transition hover:bg-slate-50 sm:px-6"
                  >
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getFileIconClass(file.mimeType)}`}>
                      {getFileIcon(file.mimeType)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {file.displayName || file.originalName || file.filename || 'Untitled file'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatFileSize(Number(file.size) || 0)}
                        {formatDate(file.uploadDate || file.createdAt) && (
                          <> · {formatDate(file.uploadDate || file.createdAt)}</>
                        )}
                      </p>
                    </div>
                    <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
                      <LockKeyhole className="mr-1 h-3.5 w-3.5" />
                      Protected
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <FolderOpen className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">No files uploaded yet</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {isBlocked 
                    ? 'Your Cloud Storage access has been blocked. Contact your administrator to restore access.' 
                    : 'Upload your first file to start using your secure storage.'
                  }
                </p>
                {isBlocked ? (
                  <button
                    type="button"
                    disabled
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-400 cursor-not-allowed"
                    title="Cloud Storage access is blocked"
                  >
                    <Upload className="h-4 w-4" />
                    Upload a file (Blocked)
                    <LockKeyhole className="h-4 w-4" />
                  </button>
                ) : (
                  <Link
                    to="/files"
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
                  >
                    <Upload className="h-4 w-4" />
                    Upload a file
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                  <FolderOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">File categories</h2>
                  <p className="text-xs text-slate-500">Your files by type</p>
                </div>
              </div>
              {Object.keys(stats.categories).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(stats.categories).map(([category, count]) => {
                    const Icon = getCategoryIconComponent(category);
                    const share = stats.totalFiles
                      ? Math.round((count / stats.totalFiles) * 100)
                      : 0;
                    return (
                      <div key={category}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <Icon className="h-4 w-4 text-violet-600" />
                            {category}
                          </div>
                          <span className="text-xs font-semibold text-slate-500">
                            {count} · {share}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Categories will appear here after you upload files.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-white p-3 text-violet-600 shadow-sm">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">Your files stay protected</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    SecureCloud keeps your stored files protected with encrypted cloud storage and account-based access.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-500 sm:flex-row">
          <p>SecureCloud · Your files, protected.</p>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Secure storage dashboard</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

function StorageMetric({ label, value, valueClass = 'text-slate-900' }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className={`mt-1 break-words text-lg font-bold ${valueClass}`}>
        {value}
      </p>
    </div>
  );
}

function getFileCategory(mimeType = '') {
  if (mimeType.startsWith('image/')) return 'Images';
  if (
    mimeType === 'application/pdf' ||
    mimeType.includes('word') ||
    mimeType.includes('document') ||
    mimeType === 'text/plain'
  ) return 'Documents';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) {
    return 'Spreadsheets';
  }
  return 'Other';
}

function getFileIcon(mimeType = '') {
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-5 w-5" />;
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return <FileSpreadsheet className="h-5 w-5" />;
  }
  if (mimeType === 'application/pdf' || mimeType.includes('word')) {
    return <FileText className="h-5 w-5" />;
  }
  return <File className="h-5 w-5" />;
}

function getFileIconClass(mimeType = '') {
  if (mimeType.startsWith('image/')) return 'bg-sky-50 text-sky-600';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return 'bg-emerald-50 text-emerald-600';
  }
  if (mimeType === 'application/pdf' || mimeType.includes('word')) {
    return 'bg-rose-50 text-rose-600';
  }
  return 'bg-indigo-50 text-indigo-600';
}

function getCategoryIconComponent(category) {
  if (category === 'Images') return ImageIcon;
  if (category === 'Spreadsheets') return FileSpreadsheet;
  if (category === 'Documents') return FileText;
  return FolderOpen;
}

function formatDate(date) {
  if (!date) return '';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '';
  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function StatCard({ title, value, icon: Icon, description, iconClass }) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-violet-100 hover:shadow-lg hover:shadow-violet-950/5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default Dashboard;
