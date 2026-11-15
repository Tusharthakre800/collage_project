import { useState, useCallback } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Loader2, LockKeyhole } from 'lucide-react';
import { validateFile, formatFileSize } from '../utils/helpers';
import { filesAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const FileUpload = ({ onUploadComplete, maxFiles = 1, isBlocked = false }) => {
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, []);

  const handleFileSelect = useCallback((e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  }, []);

  const handleFiles = (fileList) => {
    const newFiles = Array.from(fileList);
    
    newFiles.forEach((file) => {
      const validation = validateFile(file);
      if (!validation.valid) {
        toast.error(`${file.name}: ${validation.error}`);
        return;
      }

      if (files.length + 1 > maxFiles) {
        toast.error(`Maximum ${maxFiles} file(s) allowed`);
        return;
      }

      setFiles(prev => [...prev, {
        file,
        id: Date.now() + Math.random(),
        progress: 0,
        status: 'pending', // pending, uploading, completed, error
        error: null,
      }]);
    });
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const uploadFiles = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    if (pendingFiles.length === 0) return;

    setUploading(true);

    for (const fileItem of pendingFiles) {
      try {
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, status: 'uploading', progress: 0 } : f
        ));

        const response = await filesAPI.upload(fileItem.file, (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setFiles(prev => prev.map(f => 
            f.id === fileItem.id ? { ...f, progress } : f
          ));
        });

        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, status: 'completed', progress: 100 } : f
        ));

        toast.success(`${fileItem.file.name} uploaded successfully`);
      } catch (error) {
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { 
            ...f, 
            status: 'error', 
            error: error.response?.data?.message || 'Upload failed' 
          } : f
        ));
        // Error toast handled by API interceptor for STORAGE_BLOCKED
        if (error.response?.data?.code !== 'STORAGE_BLOCKED') {
          toast.error(`${fileItem.file.name}: Upload failed`);
        }
      }
    }

    setUploading(false);
    
    const completedFiles = files.filter(f => f.status === 'completed');
    if (completedFiles.length > 0 && onUploadComplete) {
      onUploadComplete();
    }

    // Clear completed files after a delay
    setTimeout(() => {
      setFiles(prev => prev.filter(f => f.status !== 'completed'));
    }, 2000);
  };

  const hasPendingFiles = files.some(f => f.status === 'pending');
  const hasUploadingFiles = files.some(f => f.status === 'uploading');

  return (
    <div className="card">
      {/* Blocked state banner */}
      {isBlocked && (
        <div className="relative flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 mb-4" role="alert">
          <div className="flex-shrink-0 rounded-lg bg-rose-100 p-2 text-rose-600">
            <LockKeyhole className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-rose-900">Upload Blocked</h4>
            <p className="mt-0.5 text-sm text-rose-700">
              Your account has been blocked from Cloud Storage. You cannot upload files.
            </p>
          </div>
        </div>
      )}

      <div 
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          isBlocked
            ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
            : dragActive 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragEnter={isBlocked ? undefined : handleDrag}
        onDragLeave={isBlocked ? undefined : handleDrag}
        onDragOver={isBlocked ? undefined : handleDrag}
        onDrop={isBlocked ? undefined : handleDrop}
      >
        <input
          type="file"
          id="file-upload"
          className="hidden"
          onChange={handleFileSelect}
          multiple={maxFiles > 1}
          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={isBlocked}
        />
        
        <label htmlFor="file-upload" className={isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'}>
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
            <Upload className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-lg font-medium text-gray-900 mb-1">
            {isBlocked ? 'Upload Blocked' : dragActive ? 'Drop files here' : 'Drag & drop files here'}
          </p>
          <p className="text-gray-500 mb-4">
            {isBlocked ? 'Cloud Storage access is blocked for your account' : 'or click to browse'}
          </p>
          <p className="text-sm text-gray-400">
            Max 10MB • JPEG, PNG, GIF, WebP, PDF, DOC, DOCX, XLS, XLSX, TXT
          </p>
        </label>
      </div>

      {files.length > 0 && (
        <div className="p-6 border-t border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">Selected Files</h3>
            {hasPendingFiles && !uploading && !isBlocked && (
              <button
                onClick={uploadFiles}
                className="btn-primary text-sm"
                disabled={hasUploadingFiles}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload All
              </button>
            )}
            {isBlocked && hasPendingFiles && (
              <button
                type="button"
                disabled
                className="btn-secondary text-sm cursor-not-allowed"
                title="Upload blocked - Cloud Storage access is blocked"
              >
                <LockKeyhole className="w-4 h-4 mr-2" />
                Upload Blocked
              </button>
            )}
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto">
            {files.map((fileItem) => (
              <div key={fileItem.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                  {fileItem.status === 'completed' ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : fileItem.status === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  ) : fileItem.status === 'uploading' ? (
                    <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-gray-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{fileItem.file.name}</p>
                  <p className="text-xs text-gray-500">{formatFileSize(fileItem.file.size)}</p>
                  {fileItem.status === 'uploading' && (
                    <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 rounded-full transition-all duration-200"
                        style={{ width: `${fileItem.progress}%` }}
                      />
                    </div>
                  )}
                  {fileItem.status === 'error' && (
                    <p className="text-xs text-red-500 mt-1">{fileItem.error}</p>
                  )}
                </div>

                <button
                  onClick={() => removeFile(fileItem.id)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                  disabled={fileItem.status === 'uploading'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;