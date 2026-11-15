import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { filesAPI } from '../services/api';
import {
  Loader2,
  ShieldCheck,
  HardDrive,
  RefreshCw,
  Upload,
  Files as FilesIcon,
  Cloud,
  LockKeyhole,
  FolderOpen,
  AlertCircle,
  UserCog,
} from 'lucide-react';
import FileUpload from '../components/FileUpload';
import FileList from '../components/FileList';
import { formatFileSize } from '../utils/helpers';
import { toast } from 'react-hot-toast';

const Files = () => {
  const { isBlocked } = useAuth();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [storageUsage, setStorageUsage] = useState({
    storageLimit: 0,
    storageUsed: 0,
    storageRemaining: 0,
    percentageUsed: 0,
  });

  const loadFiles = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      const response = await filesAPI.list();
      const fileItems = response?.data?.data?.files;

      if (!Array.isArray(fileItems)) {
        throw new Error('Invalid files response');
      }

      setFiles(fileItems);
    } catch (error) {
      console.error('Failed to load files:', error);
      toast.error(error.response?.data?.message || 'Failed to load files');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadStorageUsage = useCallback(async () => {
    try {
      const response = await filesAPI.getStorageUsage();
      setStorageUsage(response?.data?.data || {});
    } catch (error) {
      console.error('Failed to load storage usage:', error);
    }
  }, []);

  const refreshAll = useCallback(() => {
    loadFiles(true);
    loadStorageUsage();
  }, [loadFiles, loadStorageUsage]);

  useEffect(() => {
    loadFiles();
    loadStorageUsage();
  }, [loadFiles, loadStorageUsage]);

  const handleUploadComplete = () => {
    loadFiles(true);
    loadStorageUsage();
  };

  const percentage = Math.min(
    Math.max(Number(storageUsage.percentageUsed) || 0, 0),
    100
  );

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
                Your account has been blocked from using Cloud Storage. You cannot upload, download, delete, rename, or manage files.
              </p>
              <p className="mt-2 text-sm text-rose-700">
                Please contact the administrator for assistance.
              </p>
            </div>
          </div>
        )}

        {/* Page heading */}
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-800 p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 -z-10 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Private and encrypted cloud storage
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                My Files
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">
                Organize, upload and manage your documents securely in one place.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
                  <FilesIcon className="h-4 w-4" />
                  {files.length} {files.length === 1 ? 'file' : 'files'} stored
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-emerald-200">
                  <LockKeyhole className="h-4 w-4" />
                  Protected storage
                </span>
              </div>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[230px]">
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="rounded-xl bg-white/10 p-3">
                  <Cloud className="h-6 w-6 text-violet-200" />
                </div>
                <div>
                  <p className="text-xs text-indigo-200">Your cloud space</p>
                  <p className="mt-1 text-lg font-bold">
                    {formatFileSize(storageUsage.storageRemaining || 0)}
                  </p>
                  <p className="text-xs text-indigo-200/80">available</p>
                </div>
              </div>
              <div className="w-full">
                <FileUpload onUploadComplete={handleUploadComplete} maxFiles={10} isBlocked={isBlocked} />
              </div>
            </div>
          </div>
        </section>

        {/* Storage overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <HardDrive className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Storage usage
                </h2>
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
                  className={`h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 transition-all duration-500 ${
                    percentage >= 90 ? 'from-amber-500 to-rose-500' : ''
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="w-12 text-right text-sm font-bold tabular-nums text-slate-700">
                {percentage}%
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StorageMetric
              label="Total limit"
              value={formatFileSize(storageUsage.storageLimit || 0)}
            />
            <StorageMetric
              label="Used"
              value={formatFileSize(storageUsage.storageUsed || 0)}
              valueClass="text-indigo-600"
            />
            <StorageMetric
              label="Remaining"
              value={formatFileSize(storageUsage.storageRemaining || 0)}
              valueClass="text-emerald-600"
            />
            <StorageMetric
              label="Utilization"
              value={`${percentage}%`}
              valueClass="text-violet-600"
            />
          </div>
        </section>

        {/* File list heading */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Your documents
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              All your uploaded files, in one secure place.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>

        {/* File list */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                <FolderOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">File library</h3>
                <p className="text-xs text-slate-500">
                  {files.length} {files.length === 1 ? 'item' : 'items'}
                </p>
              </div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secure
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50">
                <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
              </div>
              <p className="text-sm font-medium text-slate-500">
                Loading your secure files...
              </p>
            </div>
          ) : (
            <div className="max-h-[calc(3*80px)] overflow-y-auto p-3 sm:p-5">
              <FileList files={files} onRefresh={refreshAll} isBlocked={isBlocked} />
            </div>
          )}
        </section>

        {/* Security note */}
        <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-indigo-50 p-4 sm:p-5">
          <div className="rounded-xl bg-white p-2.5 text-violet-600 shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Your privacy comes first
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
              Your documents are stored in your private cloud space. Only access
              your files through your authenticated SecureCloud account.
            </p>
          </div>
        </div>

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

export default Files;
