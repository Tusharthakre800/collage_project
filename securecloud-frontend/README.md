# SecureCloud Frontend

React 19 + Vite + Tailwind CSS v4 frontend for SecureCloud - a secure cloud file storage application.

## 🚀 Features

### Pages
- **Login** (`/login`) - Email/password, show/hide password, "Forgot password?" link, role-based redirection
- **Register** (`/register`) - Name, email, password, confirm password, strength indicator
- **Forgot Password** (`/forgot-password`) - Email input, validation, success state
- **Reset Password** (`/reset-password/:token`) - New password + confirm, strength indicator
- **Dashboard** (`/dashboard`) - Stats cards, quick upload, recent files, category breakdown, storage indicator, blocked user banner
- **My Support Requests** - Ticket statuses and administrator replies on the user dashboard; the list has a fixed-height scrolling area
- **Help & Support** - Available from the user navbar to create tickets and review recent requests
- **Files** (`/files`) - File upload, search, filter, sort, download, delete, rename, blocked user banner
- **Profile** (`/profile`) - Profile info, change password, profile picture upload/remove
- **Admin Dashboard** (`/admin/dashboard`) - System stats, AdminLayout
- **Support Requests** (`/admin/support`) - Admin ticket inbox with search, status filters, replies, status updates, and storage request decisions
- **Admin Users** (`/admin/users`) - User management table, block/unblock users, storage allocation (50 MB increments)
- **Admin Storage** (`/admin/storage`) - Storage management
- **Admin Audit Logs** (`/admin/audit-logs`) - Audit log viewer
- **Superadmin Profile** (`/superadmin/profile`) - Superadmin profile
- **Superadmin Admins** (`/superadmin/admins`) - Admin management (create, status, delete, reset password)

### Components
- **Layout** - Sidebar navigation, responsive design (user routes)
- **AdminLayout** - Admin navigation (no online features: removed Online Now card, Online Users button, Server icon, Online/Offline indicators)
- **Navbar** - User dropdown with profile picture/avatar
- **SupportTicketModal** - Ticket form and recent user ticket statuses/replies
- **Avatar** - Profile picture with initials fallback, multiple sizes
- **FileUpload** - Drag & drop, progress bar, validation, disabled for blocked users
- **FileList** - Grid view, search, category filter, sort, actions menu, actions disabled for blocked users
- **StatCard** - Dashboard statistics display
- **EmptyState** - Reusable empty states (dashboard, search, no files)
- **ProtectedRoute** - Redirects unauthenticated users, redirects admins from user routes
- **AdminProtectedRoute** - Protects admin routes (admin/superadmin only)
- **PublicRoute** - Redirects authenticated users from auth pages

### Key Features

#### Authentication & Authorization
- JWT authentication via Axios interceptors
- Automatic token refresh handling
- Complete user object stored in AuthContext/localStorage (role, isActive, mustChangePassword, isBlocked)
- Role-based redirection on login:
  1. `mustChangePassword === true` → Password change page
  2. `role === "superadmin" || role === "admin"` → `/admin/dashboard`
  3. `role === "user"` → `/dashboard`
- Admins never redirected to user routes (`/dashboard`, `/files`)
- Admin routes use AdminLayout, user routes use Layout

#### Blocked User Experience (NEW)
- Blocked users can log in successfully
- Blocked users can access Profile page
- **Storage features blocked**: Dashboard and Files show banner
- **FileUpload**: Drag-drop disabled, file input disabled, "Upload Blocked" button
- **FileList**: Download/rename/delete disabled with lock icons, blocked banner
- **Single toast notification** for multiple simultaneous API failures (React Hot Toast `toastId` deduplication in axios interceptor)

#### Storage Management
- Storage progress bar updates immediately after admin allocation changes
- Admin storage allocation in 50 MB increments per user
- Real-time storage usage display

#### Help & Support
- Users can submit tickets for Storage Increase, Upload Problem, Account Problem, Login Problem, or Other
- Storage increase requests offer 50 MB, 100 MB, 150 MB, and 200 MB options
- The user dashboard shows ticket status and administrator replies; the ticket list stays a fixed height and scrolls internally
- Admins can open **Support Requests** from the admin sidebar at `/admin/support` to search/filter tickets, reply, change status, and approve/reject storage requests
- Approved storage requests update the user's existing allocation and create an audit log
- The backend validates ticket fields, limits support API calls, rejects recent duplicate submissions, and restricts user ticket access to the owner

#### Notifications
- Toast notifications (success/error) via React Hot Toast
- **Centralized duplicate prevention**: STORAGE_BLOCKED errors use fixed `toastId` to prevent multiple toasts
- No duplicate toasts from Dashboard (3 requests), Files (multiple requests), or repeated navigation

#### API Layer (`src/services/api.js`)
- Axios instance with request/response interceptors
- Auth token automatically attached
- 401 handling → redirect to login
- Support API methods for ticket creation, user ticket list/details, and admin ticket management
- **STORAGE_BLOCKED handling** → single toast with `toastId: 'storage-blocked-notification'`
- Fixed query string separator for admin endpoints (was `&`, now `?`)
- Cache-busting timestamps on admin GET requests

#### Real-time (Socket.IO)
- Fixed Socket.IO connection URL (removed `/api` from VITE_API_URL)
- Removed online user tracking

### Blocked User Flow
```
User clicks Dashboard/Files
    ↓
Multiple API requests fire (list, storage/usage, etc.)
    ↓
Backend returns 403 { code: 'STORAGE_BLOCKED', message: '...' }
    ↓
Axios interceptor catches error
    ↓
toast.error(message, { id: 'storage-blocked-notification' })
    ↓
React Hot Toast deduplicates by ID → ONLY ONE TOAST SHOWN
```

## 🛠 Tech Stack
- **Framework**: React 19
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (PostCSS)
- **Routing**: React Router v7
- **HTTP Client**: Axios (with interceptors)
- **Icons**: Lucide React
- **Notifications**: React Hot Toast (with toastId deduplication)
- **Dev Tools**: ESLint, Prettier

## 📁 Project Structure
```
securecloud-frontend/
├── src/
│   ├── components/
│   │   ├── AdminLayout.jsx        # Admin navigation (no online features)
│   │   ├── SupportTicketModal.jsx # User ticket submission and recent tickets
│   │   ├── Avatar.jsx
│   │   ├── EmptyState.jsx
│   │   ├── FileList.jsx           # Blocked user: disabled actions
│   │   ├── FileUpload.jsx         # Blocked user: disabled upload
│   │   ├── Layout.jsx             # User layout
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx     # Redirects admins from user routes
│   │   ├── AdminProtectedRoute.jsx # Protects admin routes
│   │   └── StatCard.jsx
│   ├── context/
│   │   ├── AuthContext.jsx        # Stores complete user (role, isBlocked, etc.)
│   │   └── SocketContext.jsx      # Fixed Socket.IO URL (no /api)
│   ├── pages/
│   │   ├── Dashboard.jsx          # Blocked banner, conditional upload
│   │   ├── Files.jsx              # Blocked banner, passes isBlocked to components
│   │   ├── Login.jsx              # Role-based redirection
│   │   ├── Profile.jsx
│   │   ├── Register.jsx
│   │   ├── ForgotPassword.jsx
│   │   ├── ResetPassword.jsx
│   │   ├── AdminDashboard.jsx
│   │   ├── SupportRequests.jsx    # Admin support ticket inbox and actions
│   │   ├── AdminUsers.jsx         # Block/unblock, storage allocation (50MB)
│   │   ├── AdminStorage.jsx
│   │   ├── AdminAuditLogs.jsx
│   │   ├── SuperAdminProfile.jsx
│   │   └── SuperAdminAdmins.jsx
│   ├── services/
│   │   └── api.js                 # Axios + interceptors (STORAGE_BLOCKED toastId deduplication)
│   ├── utils/
│   │   └── helpers.js             # Formatters, validators
│   ├── App.jsx                    # Routes + providers (no online users route)
│   ├── main.jsx                   # Entry point
│   └── index.css                  # Tailwind + design system
├── index.html
├── package.json
├── vite.config.js
└── postcss.config.js
```

## ⚙️ Setup & Installation

### Prerequisites
- Node.js 18+
- Backend running on `http://localhost:5000` (or configured VITE_API_URL)

### Installation
```bash
cd securecloud-frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Environment Variables
Create `.env` file:
```
VITE_API_URL=http://localhost:5000/api
```

## 🔧 Key Implementation Details

### Centralized Blocked User Toast (`src/services/api.js`)
```javascript
const STORAGE_BLOCKED_TOAST_ID = 'storage-blocked-notification';

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    if (error.response?.data?.code === 'STORAGE_BLOCKED') {
      import('react-hot-toast').then(({ toast }) => {
        toast.error(
          error.response.data.message || 
          'Your account has been blocked from using Cloud Storage. Please contact the administrator for assistance.',
          { id: STORAGE_BLOCKED_TOAST_ID }
        );
      });
    }
    return Promise.reject(error);
  }
);
```

### AuthContext Stores Complete User (`src/context/AuthContext.jsx`)
```javascript
// User object includes: role, isActive, mustChangePassword, isBlocked, storageLimit, storageUsed, etc.
value={{
  user,
  login,
  register,
  logout,
  updateUser,
  isAuthenticated: !!user,
  isBlocked: user?.isBlocked || false,
}}
```

### Protected Routes
- `ProtectedRoute` - User routes, redirects admins to `/admin/dashboard`
- `AdminProtectedRoute` - Admin routes, only admin/superadmin allowed

### AdminLayout (No Online Features)
- Removed: Online Now card, Online Users button, Server icon, Online/Offline indicators
- Clean admin navigation: Dashboard, Users, Storage, Audit Logs

## 🧪 Testing Checklist
- [ ] Login → role-based redirect works
- [ ] Register → validation, password strength
- [ ] Forgot/Reset password → full flow
- [ ] Dashboard → stats, recent files, storage indicator, blocked banner
- [ ] Files → upload, search, filter, sort, download, delete, rename, blocked banner
- [ ] Profile → info edit, password change, picture upload/remove
- [ ] Navbar → avatar, dropdown, logout
- [ ] Protected routes → redirect to login, admins → `/admin/dashboard`
- [ ] Admin routes → AdminLayout, no online features
- [ ] Admin Users → block/unblock, storage allocation (50MB), pagination
- [ ] **Blocked user**: single toast for multiple API failures
- [ ] **Blocked user**: FileUpload disabled, FileList actions disabled
- [ ] Responsive design → mobile, tablet, desktop
- [ ] Storage progress bar → immediate update after admin allocation change

## 📦 Build for Production
```bash
npm run build
# Output in dist/
```

## 📝 License
MIT License