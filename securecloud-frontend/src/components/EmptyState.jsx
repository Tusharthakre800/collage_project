import {
  Upload,
  FolderOpen,
  Search,
  Shield,
} from 'lucide-react';

const EmptyState = ({
  icon: Icon = FolderOpen,
  title,
  description,
  action,
  actionLabel,
}) => {
  return (
    <div className="empty-state animate-fade-in">
      <div className="empty-state-icon bg-gray-100 rounded-full flex items-center justify-center">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>

      <h3 className="empty-state-title">{title}</h3>

      <p className="empty-state-description">{description}</p>

      {action && actionLabel && (
        <button
          type="button"
          onClick={action}
          className="btn-primary"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

// Empty files state
export const EmptyFiles = ({ onUpload }) => (
  <EmptyState
    icon={Upload}
    title="No files yet"
    description="Get started by uploading your first file. All files are encrypted and stored securely."
    action={onUpload}
    actionLabel="Upload File"
  />
);

// Empty search state
export const EmptySearch = () => (
  <EmptyState
    icon={Search}
    title="No files found"
    description="Try adjusting your search or filter criteria."
  />
);

// Empty dashboard state
export const EmptyDashboard = ({ onAction }) => (
  <EmptyState
    icon={Shield}
    title="Welcome to SecureCloud"
    description="Your secure cloud storage is ready. Upload files to get started."
    action={onAction}
    actionLabel="Upload File"
  />
);

export default EmptyState;