# SecureCloud - Cloud-Based Secure File Storage System

A full-stack MERN application for secure file storage with end-to-end encryption, user authentication, storage quotas, and profile management.

## 🚀 Features

### Backend (Node.js + Express + MongoDB)

#### Authentication & Authorization
- User registration & login with bcrypt password hashing (12 rounds)
- JWT token generation & verification (7-day expiry)
- Protected routes with authentication middleware
- Logout endpoint (client-side token removal)
- Duplicate email prevention with unique index
- Password strength validation (8+ chars, uppercase, lowercase, number)
- User ownership verification on all operations
- **Role-based access control**: user, admin, superadmin
- **Admin verification**: `admin98345@securecloud.local` seeded as superadmin with `isActive: true`, `mustChangePassword: false`
- **Login API** returns complete user object (role, isActive, mustChangePassword, isBlocked)
- **Blocked user access control**: Blocked users can log in and access profile but NOT storage operations

#### Password Recovery
- Forgot password: generates cryptographically secure token (32 bytes)
- Token hashed with SHA-256 before database storage
- 15-minute token expiration
- Reset password: verifies token, validates new password, hashes with bcrypt
- Token cleanup after successful reset
- Nodemailer + Gmail SMTP for email delivery
- Generic responses to prevent email enumeration
- Rate limiting: 3 requests/hour (forgot), 5 requests/15min (reset)

#### User & Profile Management
- Get/update profile details (name, email)
- Profile picture upload (JPG/PNG/WebP, 2MB max)
- Profile picture removal
- Change password (requires current password)
- Profile picture served securely via authenticated endpoint
- **Blocked users can still access profile/account info**

#### Help & Support Tickets
- Authenticated users can submit support requests for Storage Increase, Upload Problem, Account Problem, Login Problem, or Other
- Storage requests support 50 MB, 100 MB, 150 MB, or 200 MB options
- Users can list and view their own tickets; ticket ownership is enforced by the backend
- Admins can list and view all tickets, reply, and set status to Open, In Progress, Resolved, or Rejected
- Admins can approve or reject storage requests; approvals update the user's existing additional storage allocation
- Storage decisions are recorded in the existing audit log system
- Ticket input is validated, requests are rate limited, and identical submissions are rejected within a 15-minute window

#### Security Notifications
- Centralized, authenticated notification history for storage allocation changes, logins from new devices, repeated failed login attempts, password changes/resets, and account blocks/unblocks
- Failed-login alerts are generated after 5 failed attempts within 15 minutes; device IDs are hashed before being stored
- Password-change notifications cover regular and first-time changes; reset notifications are created for successfully sent reset requests and completed password resets
- Account block/unblock alerts are sent when an administrator actually changes the account's status
- Users can view recent alerts and unread counts, mark notifications individually or all at once, and receive new alerts over the authenticated socket connection
- Notification APIs are owner-scoped; each user can only read or update their own notifications
- API: `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:id/read`, and `PATCH /api/notifications/read-all`

#### File Management
- **Upload**: AES-256-GCM encryption, 10MB max, MIME type validation
- **List**: Pagination, sorting, search, filter by category
- **Download**: Decrypted on-the-fly, original filename preserved
- **Delete**: GCS cleanup + database removal + storage decrement
- **Rename**: Display name only (preserves original filename & GCS object)
- **File info**: Metadata without encryption details
- **Storage usage**: Limit, used, remaining, percentage
- **Storage allocation**: Admin can adjust user storage in 50 MB increments

#### File Security
- AES-256-GCM encryption with unique IVs (16 bytes) + auth tags
- 32-byte encryption key validation at startup
- Private Google Cloud Storage bucket
- Uniform bucket-level access (no public ACLs)
- Secure object naming: `timestamp-uuid.ext`
- Profile pictures stored unencrypted in separate GCS folder
- Authorized downloads only (ownership verification)
- **Blocked users cannot perform any storage operations** (upload, download, delete, rename, list, storage usage)

#### Storage Quota (300 MB per user default)
- Automatic quota assignment on registration (314,572,800 bytes)
- Atomic quota checks using MongoDB `$expr` operator
- Automatic storage tracking on upload/delete
- Rollback on failure (GCS cleanup if DB save fails)
- Concurrent upload protection via atomic operations
- Negative storage prevention (schema min: 0)
- **Admin storage management**: Increase/decrease in 50 MB increments per user
- **Immediate progress bar updates** after storage changes

#### Database Models
- **User**: name, email (unique), password (hashed), storageLimit/Used, profilePicture, resetToken/Expiry, role, isActive, mustChangePassword, **isBlocked, blockedAt, blockedBy, blockReason**
- **File**: owner ref, originalFilename, displayName, objectName (unique), mimeType, size, encryption metadata
- **SupportTicket**: userId, category, subject, message, requestedStorage, status, adminReply, reviewer and storage decision metadata, timestamps
- **SecurityNotification**: userId, type, title, message, severity, read state, metadata, timestamp
- **LoginAttempt**: userId and attempt timestamp with automatic expiration
- **User recognized devices**: hashed device identifiers and first/last-seen timestamps
- Indexes: owner+uploadDate, email unique

#### Security Middleware
- Helmet (CSP, security headers)
- CORS (whitelisted origins + localhost in dev)
- **Two-tier rate limiting**: 
  - General APIs: 500 requests/15min per user (admin, users, superadmin endpoints)
  - Storage/File APIs: 300 requests/hour per user (upload, download, list, delete, rename, storage usage)
- Body size limits (10MB)
- Centralized error handling (AppError + catchAsync)
- NoSQL injection protection (Mongoose validation)
- Environment validation at startup
- Graceful shutdown handling
- **Storage access authorization middleware** (`authorizeStorageAccess`) - blocks storage operations for blocked users

#### Admin Panel Features
- Dashboard with system stats
- User management (list, search, filter, sort, pagination)
- User status toggle (active/inactive)
- User role assignment (user/admin)
- **User blocking/unblocking** with reason
- Storage allocation management (50 MB increments)
- Audit logs (paginated, filterable)
- **Support Requests**: ticket inbox, replies, status updates, and storage request decisions
- **Superadmin-only admin management**
- **Removed**: Online Now card, Online Users button, Server icon, Online/Offline indicators

---

### Frontend (React 19 + Vite + Tailwind CSS v4)

#### Pages
- **Login** (`/login`) - Email/password, show/hide password, "Forgot password?" link, **role-based redirection**
- **Register** (`/register`) - Name, email, password, confirm password, strength indicator
- **Forgot Password** (`/forgot-password`) - Email input, validation, success state
- **Reset Password** (`/reset-password/:token`) - New password + confirm, strength indicator
- **Dashboard** (`/dashboard`) - Stats cards, quick upload, recent files, category breakdown, storage indicator, **blocked user banner**
- **My Support Requests** - Ticket status and admin replies on the user dashboard; users submit tickets from **Help / Support** in the navbar
- **Notification History** (`/notifications`) - Security alerts with severity/read indicators and a Mark All as Read action; the navbar bell shows unread count and recent alerts
- **Files** (`/files`) - File upload, search, filter, sort, download, delete, rename, **blocked user banner**
- **Profile** (`/profile`) - Profile info, change password, profile picture upload/remove
- **Admin Dashboard** (`/admin/dashboard`) - System stats, **AdminLayout**
- **Admin Support Requests** (`/admin/support`) - Search/filter tickets, reply, update status, approve/reject storage increase requests
- **Admin Users** (`/admin/users`) - User management table, **block/unblock users**, storage allocation
- **Admin Storage** (`/admin/storage`) - Storage management
- **Admin Audit Logs** (`/admin/audit-logs`) - Audit log viewer

#### Components
- **Layout** - Sidebar navigation, responsive design
- **Navbar** - User dropdown with profile picture/avatar
- **SupportTicketModal** - Submit support requests and review recent ticket statuses and admin replies
- **Avatar** - Profile picture with initials fallback, multiple sizes
- **FileUpload** - Drag & drop, progress bar, validation, **disabled for blocked users**
- **FileList** - Grid view, search, category filter, sort, actions menu, **actions disabled for blocked users**
- **StatCard** - Dashboard statistics display
- **EmptyState** - Reusable empty states (dashboard, search, no files)
- **ProtectedRoute** - Redirects unauthenticated users, **redirects admins from user routes**
- **AdminProtectedRoute** - Protects admin routes (admin/superadmin only)
- **PublicRoute** - Redirects authenticated users from auth pages

#### Features
- JWT authentication via Axios interceptors
- Automatic token refresh handling
- Toast notifications (success/error) with **duplicate prevention via toastId**
- **Centralized blocked-user notification** - Single toast for multiple simultaneous STORAGE_BLOCKED errors
- Loading states on all async operations
- Form validation with inline errors
- Password visibility toggles
- Responsive design (mobile-first)
- Consistent design system (CSS variables + Tailwind utilities)
- Support ticket status and reply visibility; dashboard ticket list is fixed-height with internal scrolling
- **Blocked user UI**: Banners on Dashboard/Files, disabled upload/download/rename/delete, lock icons

#### Blocked User Experience
- Can log in successfully
- Can access Profile page
- **Cannot access storage features**: Dashboard shows banner, Files page shows banner
- **FileUpload**: Drag-drop disabled, file input disabled, "Upload Blocked" button
- **FileList**: Download/rename/delete disabled with lock icons, blocked banner
- **Single toast notification** regardless of how many API calls fail simultaneously (React Hot Toast `toastId` deduplication)

---

### Admin & Superadmin Features

#### Admin Routes (use AdminLayout)
- `/admin/dashboard` - System overview stats
- `/admin/support` - Review and manage support tickets
- `/admin/users` - User management with blocking, role change, storage allocation
- `/admin/storage` - Storage management
- `/admin/audit-logs` - System audit logs

#### Superadmin Routes (use AdminLayout)
- `/superadmin/profile` - Superadmin profile
- `/superadmin/admins` - Admin management (create, status, delete, reset password)

#### Role-Based Redirection (Login)
1. `mustChangePassword === true` → Password change page
2. `role === "superadmin" || role === "admin"` → `/admin/dashboard`
3. `role === "user"` → `/dashboard`
4. **Admins never redirected to user routes** (`/dashboard`, `/files`)

#### Protected Route Logic
- `/admin/*` → AdminProtectedRoute (admin/superadmin only)
- `/dashboard`, `/files`, `/profile` → ProtectedRoute (users only, admins redirected to `/admin/dashboard`)

---

## 🛠 Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js 5
- **Database**: MongoDB + Mongoose ODM
- **Storage**: Google Cloud Storage (@google-cloud/storage)
- **Authentication**: jsonwebtoken + bcryptjs
- **Encryption**: Node.js crypto (AES-256-GCM)
- **Email**: Nodemailer (Gmail SMTP)
- **Security**: helmet, cors, express-rate-limit
- **Validation**: Mongoose schema + custom middleware
- **Dev Tools**: nodemon

### Frontend
- **Framework**: React 19
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (PostCSS)
- **Routing**: React Router v7
- **HTTP Client**: Axios (with interceptors)
- **Icons**: Lucide React
- **Notifications**: React Hot Toast (with toastId deduplication)
- **Dev Tools**: ESLint, Prettier

---

## 📁 Project Structure

```
securecloud-project/
├── securecloud-backend/
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── storage.js         # GCS initialization
│   ├── controllers/
│   │   ├── authController.js  # Auth + password reset + blocked user login
│   │   ├── fileController.js  # File CRUD + storage
│   │   ├── userController.js  # Profile + profile picture
│   │   ├── adminController.js # Admin user management, blocking, storage
│   │   └── supportController.js # User tickets and admin support actions
│   ├── middleware/
│   │   ├── auth.js            # JWT auth + authorizeStorageAccess + authorizeAdmin/superadmin
│   │   ├── errorHandler.js    # Centralized error handling (fixed catchAsync)
│   │   └── rateLimiter.js     # Two-tier: general (500/15min) + storage (300/hour)
│   ├── models/
│   │   ├── User.js            # User schema with isBlocked, blockedAt, blockedBy, blockReason
│   │   ├── File.js            # File schema
│   │   └── SupportTicket.js   # Support ticket schema and indexes
│   ├── routes/
│   │   ├── authRoutes.js      # /api/auth/*
│   │   ├── fileRoutes.js      # /api/files/* (with authorizeStorageAccess middleware)
│   │   ├── userRoutes.js      # /api/users/*
│   │   ├── supportRoutes.js   # /api/support/* (authenticated user tickets)
│   │   ├── adminRoutes.js     # /api/admin/* (fixed 404 for /users)
│   │   └── superAdminRoutes.js # /api/superadmin/*
│   ├── services/
│   │   ├── emailService.js    # Nodemailer setup
│   │   └── storageService.js  # GCS operations
│   ├── utils/
│   │   └── encryption.js      # AES-256-GCM encrypt/decrypt
│   ├── scripts/
│   │   └── migrateStorageQuota.js
│   ├── .env                   # Environment variables
│   ├── server.js              # Express app entry point (route mounting)
│   └── package.json
│
└── securecloud-frontend/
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
    │   │   ├── SupportRequests.jsx    # Admin ticket inbox and actions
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

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Google Cloud Project with Storage API enabled
- Gmail account with App Password (for emails)

### Backend Setup

```bash
cd securecloud-backend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your credentials:
# PORT=5000
# MONGODB_URI=mongodb://127.0.0.1:27017/securecloud
# GCP_PROJECT_ID=your-project-id
# GCS_BUCKET_NAME=your-bucket-name
# JWT_SECRET=your-32-char-secret
# ENCRYPTION_KEY=your-32-char-key
# EMAIL_USER=your@gmail.com
# EMAIL_PASS=your-app-password
# EMAIL_FROM=SecureCloud <your@gmail.com>
# FRONTEND_URL=http://localhost:5173

# Authenticate with GCP (for local development)
gcloud auth application-default login

# Run migration for existing users
node scripts/migrateStorageQuota.js

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd securecloud-frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## 🔐 Environment Variables

### Backend (.env)
| Variable | Description | Required |
|----------|-------------|----------|
| PORT | Server port (default: 5000) | Yes |
| MONGODB_URI | MongoDB connection string | Yes |
| GCP_PROJECT_ID | Google Cloud Project ID | Yes |
| GCS_BUCKET_NAME | GCS bucket name | Yes |
| JWT_SECRET | JWT signing secret (min 32 chars) | Yes |
| ENCRYPTION_KEY | AES-256 key (exactly 32 bytes UTF-8) | Yes |
| EMAIL_HOST | SMTP host (smtp.gmail.com) | Yes |
| EMAIL_PORT | SMTP port (587) | Yes |
| EMAIL_USER | Gmail address | Yes |
| EMAIL_PASS | Gmail App Password | Yes |
| EMAIL_FROM | Sender name + email | Yes |
| FRONTEND_URL | Frontend URL for CORS & reset links | Yes |
| NODE_ENV | development/production | No |

---

## 📡 API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/register` | Register new user | Public |
| POST | `/login` | Login user (returns role, isActive, mustChangePassword, isBlocked) | Public |
| GET | `/me` | Get current user | Private |
| PATCH | `/me` | Update profile | Private |
| PATCH | `/change-password` | Change password | Private |
| POST | `/logout` | Logout | Private |
| POST | `/forgot-password` | Request reset email | Public |
| POST | `/reset-password/:token` | Reset password | Public |

### Files (`/api/files`) - **Blocked users get 403 STORAGE_BLOCKED**
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/` | Upload file | Private |
| GET | `/` | List files (paginated) | Private |
| GET | `/storage/usage` | Get storage quota | Private |
| GET | `/:id` | Get file info | Private |
| GET | `/:id/download` | Download file | Private |
| PATCH | `/:id/rename` | Rename file (displayName) | Private |
| DELETE | `/:id` | Delete file | Private |

### Users (`/api/users`)
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/profile` | Get user profile | Private |
| GET | `/profile-picture` | Get profile picture image | Private |
| POST | `/profile-picture` | Upload profile picture | Private |
| DELETE | `/profile-picture` | Remove profile picture | Private |
| GET | `/storage-info` | Get storage info (admin) | Private (admin) |

### Support (`/api/support`) - **Authenticated users**
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/` | Create support ticket | Private |
| GET | `/` | List the current user's tickets | Private |
| GET | `/:id` | View a ticket owned by the current user | Private (owner only) |

### Admin (`/api/admin`) - **Admin/Superadmin only**
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/dashboard` | Get admin dashboard stats | Admin |
| GET | `/users` | List users (paginated, searchable) | Admin |
| GET | `/users/:id` | Get user details | Admin |
| PATCH | `/users/:id/status` | Toggle user active/inactive | Admin |
| PATCH | `/users/:id/role` | Change user role | Admin |
| PATCH | `/users/:id/storage` | Adjust user storage (50 MB increments) | Admin |
| POST | `/users/:id/block` | Block user with reason | Admin |
| POST | `/users/:id/unblock` | Unblock user | Admin |
| GET | `/audit-logs` | Get audit logs | Admin |
| GET | `/support` | List support tickets with user details | Admin |
| GET | `/support/:id` | View ticket details | Admin |
| PATCH | `/support/:id/reply` | Reply to a user ticket | Admin |
| PATCH | `/support/:id/status` | Set status to open, in_progress, resolved, or rejected | Admin |
| PATCH | `/support/:id/storage` | Approve or reject a storage increase request | Admin |

### Super Admin (`/api/superadmin`) - **Superadmin only**
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/profile` | Get superadmin profile | Superadmin |
| GET | `/admins` | List admins | Superadmin |
| POST | `/admins` | Create admin | Superadmin |
| GET | `/admins/:id` | Get admin details | Superadmin |
| PATCH | `/admins/:id/status` | Toggle admin status | Superadmin |
| DELETE | `/admins/:id` | Delete admin | Superadmin |
| POST | `/admins/:id/reset-password` | Reset admin password | Superadmin |

---

## 🔒 Security Features

- **Encryption at Rest**: All files encrypted with AES-256-GCM before GCS upload
- **Unique IVs**: Each file gets a unique 16-byte initialization vector
- **Auth Tags**: 16-byte authentication tags prevent tampering
- **Private Storage**: GCS bucket uses uniform bucket-level access (no public URLs)
- **JWT Security**: HttpOnly-compatible, 7-day expiry, secure verification
- **Password Security**: bcrypt 12 rounds, strength validation
- **Rate Limiting**: Two-tier - per-user general (500/15min) + per-user storage (300/hour)
- **Support Ticket Rate Limiting**: 50 requests/hour per authenticated user
- **CORS**: Strict origin validation
- **Input Validation**: Mongoose schemas + custom middleware
- **Error Handling**: No stack traces in production
- **Token Hashing**: Reset tokens stored as SHA-256 hashes
- **Email Enumeration Protection**: Generic responses
- **Blocked User Enforcement**: Backend middleware blocks ALL storage endpoints for blocked users
- **Centralized Error Handling**: Axios interceptor handles STORAGE_BLOCKED globally with toastId deduplication
- **Support Ticket Authorization**: Users can only view their own tickets; administrative actions require an admin role

---

## 🎨 Design System (Frontend)

### Colors
- Primary: Blue scale (50-900) - `--color-primary-*`
- Semantic: Success (emerald), Warning (amber), Error (red)

### Components (CSS Classes)
- `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`
- `.input`, `.input-error`
- `.card`, `.card-header`, `.card-body`, `.card-footer`
- `.badge`, `.badge-primary`, `.badge-success`, `.badge-warning`, `.badge-danger`
- `.drop-zone`, `.drop-zone-active`
- `.modal`, `.modal-overlay`, `.modal-header`, `.modal-body`, `.modal-footer`
- `.table`, `.alert`, `.tooltip`, `.skeleton`

### Animations
- `.animate-fade-in`, `.animate-slide-up`, `.animate-scale-in`
- `.animate-float`, `.animate-pulse-ring`
- Respects `prefers-reduced-motion`

---

## 🧪 Testing Checklist

### Backend
- [ ] Register new user → JWT returned, storage quota assigned
- [ ] Login → JWT returned, user data included (role, isActive, mustChangePassword, isBlocked)
- [ ] Duplicate email → 400 error
- [ ] Invalid credentials → 401 error
- [ ] Forgot password (existing email) → 200 + email sent
- [ ] Forgot password (non-existing) → 200 (generic response)
- [ ] Reset password (valid token) → 200 + password updated
- [ ] Reset password (expired token) → 400 error
- [ ] Upload file → encrypted in GCS, metadata in MongoDB
- [ ] Upload > 10MB → 400 error
- [ ] Upload invalid MIME → 400 error
- [ ] Upload > quota → 400 error
- [ ] List files → pagination, sorting, filtering work
- [ ] Download file → decrypted, correct filename
- [ ] Delete file → removed from GCS + MongoDB, storage freed
- [ ] Rename file → displayName updated only
- [ ] Cross-user access → 404 (ownership check)
- [ ] Profile picture upload → JPG/PNG/WebP, 2MB max
- [ ] Storage usage endpoint → correct calculations
- [ ] **Blocked user login** → 200 success, isBlocked in response
- [ ] **Blocked user storage operations** → 403 STORAGE_BLOCKED
- [ ] **Blocked user profile access** → 200 success
- [ ] **Admin block/unblock user** → updates isBlocked, blockedAt, blockedBy, blockReason
- [ ] **Admin storage allocation** → 50 MB increments, progress bar updates immediately
- [ ] Submit support ticket → allowed category, valid message, status open
- [ ] Storage increase ticket → only accepts 50, 100, 150, or 200 MB
- [ ] Duplicate support ticket within 15 minutes → rejected
- [ ] User ticket access → users can only list and view their own tickets
- [ ] Admin support workflow → list tickets, reply, and update status
- [ ] Approve storage request → user's allocation updated and audit log recorded
- [ ] Reject storage request → ticket rejected and audit log recorded
- [ ] **Rate limiting** → general APIs 500/15min, storage APIs 300/hour
- [ ] **404 fix** → GET /api/admin/users returns 200

### Frontend
- [ ] Login page → validation, error states, loading, role-based redirect
- [ ] Register page → password strength, match validation
- [ ] Forgot/Reset password → full flow works
- [ ] Dashboard → stats, recent files, storage indicator, **blocked banner**
- [ ] Files page → upload, search, filter, sort, download, delete, rename, **blocked banner**
- [ ] Profile page → info edit, password change, picture upload/remove
- [ ] Navbar → avatar, dropdown, logout
- [ ] Help & Support → submit ticket and review recent ticket status/replies
- [ ] My Support Requests → dashboard list scrolls internally when tickets exceed visible height
- [ ] Admin Support Requests → search/filter, reply, status changes, storage approval/rejection
- [ ] Protected routes → redirect to login, **admins redirected to /admin/dashboard**
- [ ] Admin routes → AdminLayout, **no online features**
- [ ] Admin Users → block/unblock, storage allocation (50MB), pagination
- [ ] **Blocked user**: single toast for multiple API failures (toastId deduplication)
- [ ] **Blocked user**: FileUpload disabled, FileList actions disabled
- [ ] Responsive design → mobile, tablet, desktop
- [ ] **Storage progress bar** → immediate update after admin allocation change

---

## 🚀 Deployment

### Backend (Google Cloud Run)
1. Build Docker image
2. Push to Container Registry
3. Deploy to Cloud Run
4. Attach service account with GCS permissions
5. Configure secrets in Secret Manager
6. Set environment variables

### Frontend (Vercel/Netlify/Cloud Storage)
1. Build: `npm run build`
2. Deploy `dist/` folder
3. Configure API URL environment variable

---

## 📝 License

MIT License - feel free to use for learning or production.

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

---

## 📞 Support

For issues or questions, please open a GitHub issue.