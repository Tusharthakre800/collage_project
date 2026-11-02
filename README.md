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

#### File Management
- **Upload**: AES-256-GCM encryption, 10MB max, MIME type validation
- **List**: Pagination, sorting, search, filter by category
- **Download**: Decrypted on-the-fly, original filename preserved
- **Delete**: GCS cleanup + database removal + storage decrement
- **Rename**: Display name only (preserves original filename & GCS object)
- **File info**: Metadata without encryption details
- **Storage usage**: Limit, used, remaining, percentage

#### File Security
- AES-256-GCM encryption with unique IVs (16 bytes) + auth tags
- 32-byte encryption key validation at startup
- Private Google Cloud Storage bucket
- Uniform bucket-level access (no public ACLs)
- Secure object naming: `timestamp-uuid.ext`
- Profile pictures stored unencrypted in separate GCS folder
- Authorized downloads only (ownership verification)

#### Storage Quota (300 MB per user)
- Automatic quota assignment on registration (314,572,800 bytes)
- Atomic quota checks using MongoDB `$expr` operator
- Automatic storage tracking on upload/delete
- Rollback on failure (GCS cleanup if DB save fails)
- Concurrent upload protection via atomic operations
- Negative storage prevention (schema min: 0)

#### Database Models
- **User**: name, email (unique), password (hashed), storageLimit/Used, profilePicture, resetToken/Expiry
- **File**: owner ref, originalFilename, displayName, objectName (unique), mimeType, size, encryption metadata
- Indexes: owner+uploadDate, email unique

#### Security Middleware
- Helmet (CSP, security headers)
- CORS (whitelisted origins + localhost in dev)
- Rate limiting: IP-based (auth) + user-based (files)
- Body size limits (10MB)
- Centralized error handling (AppError + catchAsync)
- NoSQL injection protection (Mongoose validation)
- Environment validation at startup
- Graceful shutdown handling

---

### Frontend (React 19 + Vite + Tailwind CSS v4)

#### Pages
- **Login** (`/login`) - Email/password, show/hide password, "Forgot password?" link
- **Register** (`/register`) - Name, email, password, confirm password, strength indicator
- **Forgot Password** (`/forgot-password`) - Email input, validation, success state
- **Reset Password** (`/reset-password/:token`) - New password + confirm, strength indicator
- **Dashboard** (`/dashboard`) - Stats cards, quick upload, recent files, category breakdown, storage indicator
- **Files** (`/files`) - File upload, search, filter, sort, download, delete, rename
- **Profile** (`/profile`) - Profile info, change password, profile picture upload/remove

#### Components
- **Layout** - Sidebar navigation, responsive design
- **Navbar** - User dropdown with profile picture/avatar
- **Avatar** - Profile picture with initials fallback, multiple sizes
- **FileUpload** - Drag & drop, progress bar, validation
- **FileList** - Grid view, search, category filter, sort, actions menu
- **StatCard** - Dashboard statistics display
- **EmptyState** - Reusable empty states (dashboard, search, no files)
- **ProtectedRoute** - Redirects unauthenticated users
- **PublicRoute** - Redirects authenticated users from auth pages

#### Features
- JWT authentication via Axios interceptors
- Automatic token refresh handling
- Toast notifications (success/error)
- Loading states on all async operations
- Form validation with inline errors
- Password visibility toggles
- Responsive design (mobile-first)
- Consistent design system (CSS variables + Tailwind utilities)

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
- **Notifications**: React Hot Toast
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
│   │   ├── authController.js  # Auth + password reset
│   │   ├── fileController.js  # File CRUD + storage
│   │   └── userController.js  # Profile + profile picture
│   ├── middleware/
│   │   ├── auth.js            # JWT authentication
│   │   ├── errorHandler.js    # Centralized error handling
│   │   └── rateLimiter.js     # IP & user-based rate limiting
│   ├── models/
│   │   ├── User.js            # User schema + methods
│   │   └── File.js            # File schema
│   ├── routes/
│   │   ├── authRoutes.js      # /api/auth/*
│   │   ├── fileRoutes.js      # /api/files/*
│   │   └── userRoutes.js      # /api/users/*
│   ├── services/
│   │   ├── emailService.js    # Nodemailer setup
│   │   └── storageService.js  # GCS operations
│   ├── utils/
│   │   └── encryption.js      # AES-256-GCM encrypt/decrypt
│   ├── scripts/
│   │   └── migrateStorageQuota.js
│   ├── .env                   # Environment variables
│   ├── server.js              # Express app entry point
│   └── package.json
│
└── securecloud-frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Avatar.jsx
    │   │   ├── EmptyState.jsx
    │   │   ├── FileList.jsx
    │   │   ├── FileUpload.jsx
    │   │   ├── Layout.jsx
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── StatCard.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Files.jsx
    │   │   ├── ForgotPassword.jsx
    │   │   ├── Login.jsx
    │   │   ├── Profile.jsx
    │   │   ├── Register.jsx
    │   │   └── ResetPassword.jsx
    │   ├── services/
    │   │   └── api.js         # Axios instance + interceptors
    │   ├── utils/
    │   │   └── helpers.js     # Formatters, validators
    │   ├── App.jsx            # Routes + providers
    │   ├── main.jsx           # Entry point
    │   └── index.css          # Tailwind + design system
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
| POST | `/login` | Login user | Public |
| GET | `/me` | Get current user | Private |
| PATCH | `/me` | Update profile | Private |
| PATCH | `/change-password` | Change password | Private |
| POST | `/logout` | Logout | Private |
| POST | `/forgot-password` | Request reset email | Public |
| POST | `/reset-password/:token` | Reset password | Public |

### Files (`/api/files`)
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

---

## 🔒 Security Features

- **Encryption at Rest**: All files encrypted with AES-256-GCM before GCS upload
- **Unique IVs**: Each file gets a unique 16-byte initialization vector
- **Auth Tags**: 16-byte authentication tags prevent tampering
- **Private Storage**: GCS bucket uses uniform bucket-level access (no public URLs)
- **JWT Security**: HttpOnly-compatible, 7-day expiry, secure verification
- **Password Security**: bcrypt 12 rounds, strength validation
- **Rate Limiting**: Per-IP (auth) + per-user (files) limits
- **CORS**: Strict origin validation
- **Input Validation**: Mongoose schemas + custom middleware
- **Error Handling**: No stack traces in production
- **Token Hashing**: Reset tokens stored as SHA-256 hashes
- **Email Enumeration Protection**: Generic responses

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
- [ ] Login → JWT returned, user data included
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

### Frontend
- [ ] Login page → validation, error states, loading
- [ ] Register page → password strength, match validation
- [ ] Forgot/Reset password → full flow works
- [ ] Dashboard → stats, recent files, storage indicator
- [ ] Files page → upload, search, filter, sort, download, delete, rename
- [ ] Profile page → info edit, password change, picture upload/remove
- [ ] Navbar → avatar, dropdown, logout
- [ ] Protected routes → redirect to login
- [ ] Public routes → redirect to dashboard if authenticated
- [ ] Responsive design → mobile, tablet, desktop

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