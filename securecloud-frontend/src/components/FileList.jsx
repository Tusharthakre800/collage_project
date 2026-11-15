import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Search,
  X as XIcon,
  Download,
  Trash2,
  MoreVertical,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Loader2,
  Edit2,
  Check,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  AlertCircle,
} from 'lucide-react';

import {
  formatFileSize,
  formatRelativeTime,
  getFileCategory,
} from '../utils/helpers';

import { filesAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import EmptyState, { EmptySearch } from './EmptyState';

const ITEMS_PER_PAGE = 4;

const FileList = ({ files: initialFiles = [], onRefresh, isBlocked = false }) => {
  const [files, setFiles] = useState(initialFiles);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Keep files synchronized with the parent component.
  useEffect(() => {
    setFiles(Array.isArray(initialFiles) ? initialFiles : []);
    setCurrentPage(1); // Reset to first page when files change
  }, [initialFiles]);

  // Reset to first page when search/filter/sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter, sortBy]);

  // Fetch files from backend.
  const loadFiles = async () => {
    setLoading(true);

    try {
      const response = await filesAPI.list();
      const latestFiles = response?.data?.data?.files;

      if (!Array.isArray(latestFiles)) {
        throw new Error('Invalid files response');
      }

      setFiles(latestFiles);
    } catch (error) {
      console.error('Failed to load files:', error);
      toast.error(
        error.response?.data?.message || 'Failed to load files'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    await loadFiles();

    if (onRefresh) {
      onRefresh();
    }
  };

  // Search, filter and sort files.
  const filteredFiles = useMemo(() => {
    let result = [...files];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter((file) => {
        const originalName =
          file.originalFilename || file.originalName || '';

        const displayName = file.displayName || '';

        // Also search in file extension
        const extension = originalName.split('.').pop()?.toLowerCase() || '';

        return (
          originalName.toLowerCase().includes(query) ||
          displayName.toLowerCase().includes(query) ||
          extension.includes(query)
        );
      });
    }

    if (categoryFilter !== 'all') {
      result = result.filter(
        (file) =>
          getFileCategory(file.mimeType || '') === categoryFilter
      );
    }

    result.sort((a, b) => {
      const nameA =
        a.displayName ||
        a.originalFilename ||
        a.originalName ||
        '';

      const nameB =
        b.displayName ||
        b.originalFilename ||
        b.originalName ||
        '';

      const dateA = new Date(
        a.uploadDate || a.createdAt || 0
      ).getTime();

      const dateB = new Date(
        b.uploadDate || b.createdAt || 0
      ).getTime();

      const sizeA = Number(a.size) || 0;
      const sizeB = Number(b.size) || 0;

      switch (sortBy) {
        case 'date-desc':
          return dateB - dateA;

        case 'date-asc':
          return dateA - dateB;

        case 'name-asc':
          return nameA.localeCompare(nameB);

        case 'name-desc':
          return nameB.localeCompare(nameA);

        case 'size-desc':
          return sizeB - sizeA;

        case 'size-asc':
          return sizeA - sizeB;

        default:
          return 0;
      }
    });

    return result;
  }, [files, searchQuery, categoryFilter, sortBy]);

  // Available categories.
  const categories = useMemo(() => {
    const values = new Set(
      files.map((file) =>
        getFileCategory(file.mimeType || '')
      )
    );

    return ['all', ...Array.from(values)];
  }, [files]);

  // Pagination
  const totalPages = Math.ceil(filteredFiles.length / ITEMS_PER_PAGE) || 1;
  const paginatedFiles = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredFiles.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredFiles, currentPage]);

  const goToPage = useCallback((page) => {
    const validPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(validPage);
  }, [totalPages]);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  // Download file.
  const handleDownload = async (file) => {
    try {
      const response = await filesAPI.download(file._id);

      const blob = new Blob([response.data], {
        type: file.mimeType || 'application/octet-stream',
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download =
        file.displayName ||
        file.originalFilename ||
        file.originalName ||
        'download';

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);

      toast.success('File downloaded');
    } catch (error) {
      console.error('Download failed:', error);
      // Error toast handled by API interceptor for STORAGE_BLOCKED
      if (error.response?.data?.code !== 'STORAGE_BLOCKED') {
        toast.error(error.response?.data?.message || 'Download failed');
      }
    } finally {
      setDropdownOpen(null);
    }
  };

  // Delete file.
  const handleDelete = async (file) => {
    const fileName =
      file.displayName ||
      file.originalFilename ||
      file.originalName ||
      'this file';

    if (
      !window.confirm(
        `Are you sure you want to delete "${fileName}"?`
      )
    ) {
      setDropdownOpen(null);
      return;
    }

    setDeletingId(file._id);

    try {
      await filesAPI.delete(file._id);

      setFiles((previous) =>
        previous.filter((item) => item._id !== file._id)
      );

      toast.success('File deleted');

      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Delete failed:', error);
      // Error toast handled by API interceptor for STORAGE_BLOCKED
      if (error.response?.data?.code !== 'STORAGE_BLOCKED') {
        toast.error(error.response?.data?.message || 'Delete failed');
      }
    } finally {
      setDeletingId(null);
      setDropdownOpen(null);
    }
  };

  // Start rename.
  const startRename = (file) => {
    setRenamingId(file._id);

    setRenameInput(
      file.displayName ||
        file.originalFilename ||
        file.originalName ||
        ''
    );

    setDropdownOpen(null);
  };

  const cancelRename = () => {
    setRenamingId(null);
    setRenameInput('');
  };

  // Save renamed file.
  const handleRename = async (file) => {
    const trimmedName = renameInput.trim();

    if (!trimmedName) {
      toast.error('File name cannot be empty');
      return;
    }

    if (trimmedName.length > 255) {
      toast.error('File name cannot exceed 255 characters');
      return;
    }

    const currentName =
      file.displayName ||
      file.originalFilename ||
      file.originalName ||
      '';

    if (trimmedName === currentName) {
      cancelRename();
      return;
    }

    try {
      const response = await filesAPI.rename(
        file._id,
        trimmedName
      );

      const updatedName =
        response?.data?.data?.file?.displayName ||
        trimmedName;

      setFiles((previous) =>
        previous.map((item) =>
          item._id === file._id
            ? { ...item, displayName: updatedName }
            : item
        )
      );

      toast.success('File renamed successfully');

      cancelRename();

      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Rename failed:', error);
      // Error toast handled by API interceptor for STORAGE_BLOCKED
      if (error.response?.data?.code !== 'STORAGE_BLOCKED') {
        toast.error(error.response?.data?.message || 'Rename failed');
      }
    }
  };

  // Enter to save, Escape to cancel.
  const handleKeyDown = (event, file) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleRename(file);
    } else if (event.key === 'Escape') {
      cancelRename();
    }
  };

  const handleDropdownClick = (fileId, event) => {
    event.stopPropagation();

    setDropdownOpen((current) =>
      current === fileId ? null : fileId
    );
  };

  const getOriginalName = (file) =>
    file.originalFilename ||
    file.originalName ||
    'Untitled file';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

      {/* Blocked user banner */}
      {isBlocked && (
        <div className="flex items-start gap-3 border-b border-rose-200 bg-rose-50 p-3 sm:p-4" role="alert">
          <div className="flex-shrink-0 rounded-lg bg-rose-100 p-2 text-rose-600">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-rose-900">Cloud Storage Access Blocked</h4>
            <p className="mt-0.5 text-sm text-rose-700">
              Your account has been blocked from using Cloud Storage. You cannot download, rename, or delete files.
            </p>
          </div>
        </div>
      )}

      {/* Fixed toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">

        {/* Search */}
        <div className="relative w-full flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

          <input
            type="search"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.target.blur();
                handleSearchClear();
              }
            }}
            aria-label="Search files"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-gray-400 focus:bg-white focus:ring-2 focus:ring-gray-200"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleSearchClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters and refresh */}
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">

          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            aria-label="Filter by category"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-200 sm:flex-none"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'all'
                  ? 'All Categories'
                  : category}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value)
            }
            aria-label="Sort files"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-200 sm:flex-none"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="size-desc">Size (Largest)</option>
            <option value="size-asc">Size (Smallest)</option>
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
            title="Refresh files"
            aria-label="Refresh files"
          >
            <RefreshCw
              className={`h-5 w-5 ${
                loading ? 'animate-spin' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* File list with pagination - shows 4 items per page */}
      <div
        className="overflow-y-auto max-h-[60vh] min-h-[160px] divide-y divide-slate-200 scrollbar-thin scrollbar-track-slate-100 scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400"
        aria-label="Uploaded files"
      >
        {loading ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-8">
            <Loader2 className="h-7 w-7 animate-spin text-gray-600" />
            <p className="text-sm text-slate-500">
              Loading files...
            </p>
          </div>
        ) : filteredFiles.length === 0 ? (
          searchQuery || categoryFilter !== 'all' ? (
            <EmptySearch />
          ) : (
            <EmptyState />
          )
        ) : (
          paginatedFiles.map((file) => (
            <div
              key={file._id}
              className="relative flex min-h-[84px] items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 sm:gap-4 sm:px-5"
              onClick={() => setDropdownOpen(null)}
            >
              {/* File icon */}
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getFileIconClass(
                  file.mimeType || ''
                )}`}
              >
                {getFileIcon(file.mimeType || '')}
              </div>

              {/* File details */}
              <div className="min-w-0 flex-1">
                {renamingId === file._id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={renameInput}
                      onChange={(event) =>
                        setRenameInput(event.target.value)
                      }
                      onKeyDown={(event) =>
                        handleKeyDown(event, file)
                      }
                      autoFocus
                      maxLength={255}
                      aria-label="New file name"
                      className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gray-200"
                      placeholder="Enter new name"
                    />

                    <button
                      type="button"
                      onClick={() => handleRename(file)}
                      className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50"
                      title="Save name"
                      aria-label="Save name"
                    >
                      <Check className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={cancelRename}
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                      title="Cancel rename"
                      aria-label="Cancel rename"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                      {file.displayName || getOriginalName(file)}
                    </p>

                    {file.displayName &&
                      file.displayName !== getOriginalName(file) && (
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          Original: {getOriginalName(file)}
                        </p>
                      )}

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
                      <span>
                        {formatFileSize(Number(file.size) || 0)}
                      </span>

                      <span className="text-gray-600">
                        {getFileCategory(file.mimeType || '')}
                      </span>

                      <span>
                        {formatRelativeTime(
                          file.uploadDate || file.createdAt
                        )}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* More options */}
              {renamingId !== file._id && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={(event) =>
                      handleDropdownClick(file._id, event)
                    }
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={`More options for ${getOriginalName(file)}`}
                    aria-expanded={dropdownOpen === file._id}
                  >
                    <MoreVertical className="h-5 w-5" />
                  </button>

                  {dropdownOpen === file._id && (
                    <div
                      className="absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                      onClick={(event) =>
                        event.stopPropagation()
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleDownload(file)}
                        disabled={isBlocked}
                        className={`flex w-full items-center px-4 py-2.5 text-left text-sm transition ${
                          isBlocked
                            ? 'text-slate-400 cursor-not-allowed'
                            : 'text-slate-700 hover:bg-gray-50'
                        }`}
                        title={isBlocked ? 'Download blocked - Cloud Storage access is blocked' : ''}
                      >
                        <Download className="mr-3 h-4 w-4 text-gray-600" />
                        Download
                        {isBlocked && <LockKeyhole className="ml-2 h-3.5 w-3.5 text-rose-500" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => startRename(file)}
                        disabled={isBlocked}
                        className={`flex w-full items-center px-4 py-2.5 text-left text-sm transition ${
                          isBlocked
                            ? 'text-slate-400 cursor-not-allowed'
                            : 'text-slate-700 hover:bg-gray-50'
                        }`}
                        title={isBlocked ? 'Rename blocked - Cloud Storage access is blocked' : ''}
                      >
                        <Edit2 className="mr-3 h-4 w-4 text-gray-600" />
                        Rename
                        {isBlocked && <LockKeyhole className="ml-2 h-3.5 w-3.5 text-rose-500" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(file)}
                        disabled={deletingId === file._id || isBlocked}
                        className={`flex w-full items-center px-4 py-2.5 text-left text-sm transition ${
                          isBlocked
                            ? 'text-slate-400 cursor-not-allowed'
                            : 'text-rose-600 hover:bg-rose-50 disabled:opacity-50'
                        }`}
                        title={isBlocked ? 'Delete blocked - Cloud Storage access is blocked' : ''}
                      >
                        {deletingId === file._id ? (
                          <Loader2 className="mr-3 h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="mr-3 h-4 w-4" />
                        )}
                        Delete
                        {isBlocked && <LockKeyhole className="ml-2 h-3.5 w-3.5 text-rose-500" />}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}</div>
      </div>
  );
};

// File icons.
function getFileIcon(mimeType = '') {
  if (mimeType.startsWith('image/')) {
    return <ImageIcon className="h-5 w-5" />;
  }

  if (
    mimeType.includes('spreadsheet') ||
    mimeType.includes('excel')
  ) {
    return <FileSpreadsheet className="h-5 w-5" />;
  }

  return <FileText className="h-5 w-5" />;
}

// Simple neutral icon backgrounds.
function getFileIconClass(mimeType = '') {
  if (mimeType.startsWith('image/')) {
    return 'bg-gray-100 text-gray-600';
  }

  if (
    mimeType.includes('spreadsheet') ||
    mimeType.includes('excel')
  ) {
    return 'bg-gray-100 text-gray-600';
  }

  if (mimeType === 'application/pdf') {
    return 'bg-gray-100 text-gray-600';
  }

  return 'bg-gray-100 text-gray-600';
}

export default FileList;