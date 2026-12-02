# SecureCloud

SecureCloud is a full-stack MERN cloud file-storage application that provides encrypted file uploads, per-user storage quotas, role-based administration, password recovery, support tickets, security notifications, real-time Socket.IO updates, and audit logging.

<p align="center">
  <img src="./securecloud-frontend/src/assets/hero.png" alt="SecureCloud logo artwork" width="420">
</p>

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Super Admin Setup](#super-admin-setup)
- [Application Routes](#application-routes)
- [API Reference](#api-reference)
- [Data Models](#data-models)
- [Security](#security)
- [Storage and Quota Behavior](#storage-and-quota-behavior)
- [Notifications and Real-Time Updates](#notifications-and-real-time-updates)
- [Support and Admin Workflows](#support-and-admin-workflows)
- [Scripts and Commands](#scripts-and-commands)
- [Production Considerations](#production-considerations)
- [Troubleshooting](#troubleshooting)
- [Testing Checklist](#testing-checklist)
- [License](#license)

## Overview

The repository contains two applications:

| Application | Purpose |
|---|---|
| `securecloud-backend` | Express API, MongoDB models, authentication, AES-256-GCM encryption, Google Cloud Storage integration, and Socket.IO server |
| `securecloud-frontend` | React and Vite single-page application for users, administrators, and super administrators |

The backend serves JSON APIs under `/api`, while the frontend communicates with it through Axios and connects to the same origin for Socket.IO notifications.

## Key Features

### User features

- Register and sign in with email and password
- Receive a 300 MiB default storage allocation
- Upload, list, search, filter, sort, rename, download, and delete files
- Upload AES-256-GCM-encrypted files to a private Google Cloud Storage bucket
- View storage used, remaining storage, allocation, and usage percentage
- Change profile details and password
- Upload or remove a profile picture
- Request account help or additional storage
- View support ticket replies and status updates
- View security notifications and mark alerts as read
- Receive login, password, storage, block, and security alerts
- Continue accessing profile and account information when storage access is blocked

### Administrator features

- View system-wide dashboard statistics
- Search, filter, and paginate users
- Change user account status and role
- Block or unblock users with an optional reason
- Increase or decrease a user's additional storage allocation
- Review audit logs
- Review support tickets
- Reply to tickets and change ticket status
- Approve or reject storage-increase requests
- Create, update, and manage administrator accounts from the super-admin area

### Security and platform features

- bcrypt password hashing with 12 rounds
- JWT authentication with a seven-day token lifetime
- Password reset tokens hashed with SHA-256
- Password reset email delivery through Gmail SMTP
- AES-256-GCM encryption with a unique 16-byte IV and 16-byte authentication tag per file
- Ownership checks for files and user-specific records
- Helmet security headers and restricted CORS origins
- Separate general, storage, authentication, profile, upload, and download rate limits
- Centralized Express error handling
- Real-time security notifications with Socket.IO
- Account blocking enforced by backend middleware
- MongoDB atomic storage checks and rollback behavior
- Role-based routes in both frontend and backend

## Technology Stack

### Backend

| Technology | Use |
|---|---|
| Node.js | Server runtime |
| Express 5 | HTTP API framework |
| MongoDB and Mongoose 9 | Database and schemas |
| JSON Web Token | Bearer authentication |
| bcryptjs | Password hashing |
| AES-256-GCM / Node `crypto` | File encryption |
| Google Cloud Storage | Private file and profile-picture storage |
| Multer | Multipart file uploads |
| Nodemailer | Password-reset email |
| Socket.IO | Real-time notification delivery and heartbeats |
| Helmet | Security headers |
| CORS | Cross-origin request policy |
| express-rate-limit | API abuse protection |

### Frontend

| Technology | Use |
|---|---|
| React 19 | UI library |
| React Router DOM 7 | Client-side routing |
| Vite 8 | Development server and production bundler |
| Tailwind CSS 4 | Utility-first styling |
| PostCSS | CSS processing |
| Axios | HTTP API client |
| Socket.IO Client | Real-time notifications |
| React Hot Toast | Success and error notifications |
| Lucide React | Interface icons |
| Oxlint | JavaScript/React linting |

## Architecture

```text
Browser
  |
  | HTTP/JSON (JWT Bearer token)
  v
React/Vite frontend <----> Express API
  |                           |
  | Socket.IO                |-- MongoDB (Mongoose)
  |                           |-- Google Cloud Storage
  +---------------------------|-- Nodemailer / SMTP
```

Authentication information is stored in browser `localStorage` as a JWT and serialized user object. Axios adds the JWT to protected API requests. The Socket.IO client derives its server URL from `VITE_API_URL` and authenticates with the same JWT.

## Project Structure

```text
collage_project/
├── README.md
├── securecloud-backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── storage.js            # Google Cloud Storage initialization
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── fileController.js
│   │   ├── notificationController.js
│   │   ├── superAdminController.js
│   │   ├── supportController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js               # JWT and role/storage authorization
│   │   ├── errorHandler.js       # Centralized error handling
│   │   └── rateLimiter.js
│   ├── models/
│   │   ├── AuditLog.js
│   │   ├── File.js
│   │   ├── LoginAttempt.js
│   │   ├── SecurityNotification.js
│   │   ├── SupportTicket.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── fileRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── superAdminRoutes.js
│   │   ├── supportRoutes.js
│   │   └── userRoutes.js
│   ├── scripts/
│   │   ├── createSuperAdmin.js
│   │   └── migrateStorageQuota.js
│   ├── services/
│   │   ├── emailService.js
│   │   ├── notificationService.js
│   │   ├── socketService.js
│   │   └── storageService.js
│   ├── utils/encryption.js
│   ├── server.js
│   └── package.json
└── securecloud-frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── services/api.js
    │   ├── utils/helpers.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    ├── postcss.config.js
    └── package.json
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Community Server or MongoDB Atlas
- A Google Cloud project with Cloud Storage enabled
- A GCS bucket
- Google Application Default Credentials for local GCS access
- A Gmail account and app password for password-reset email
- Windows PowerShell or a compatible terminal

## Backend Setup

```powershell
cd .\securecloud-backend
npm install
Copy-Item .env.example .env
```

If `.env.example` is not present, create `.env` manually and configure every required variable listed below.

For Google Cloud local authentication:

```powershell
gcloud auth application-default login
```

Connect the backend to MongoDB and a GCS bucket before starting it:

```powershell
npm run dev
```

The backend starts on `http://localhost:5000` by default. Verify it with:

```powershell
curl http://localhost:5000/api/health
```

## Frontend Setup

```powershell
cd .\securecloud-frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The Vite development server normally runs at `http://localhost:5173`.

The frontend `.env` file should contain:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

## Environment Variables

### Required backend variables

| Variable | Purpose |
|---|---|
| `PORT` | Express HTTP port. Defaults to `5000` but is validated as configured |
| `MONGODB_URI` | MongoDB connection URI |
| `GCP_PROJECT_ID` | Google Cloud project ID |
| `GCS_BUCKET_NAME` | Google Cloud Storage bucket name |
| `JWT_SECRET` | JWT signing secret; must be at least 32 characters |
| `ENCRYPTION_KEY` | Exactly 32 UTF-8 bytes used as the AES-256-GCM key |
| `SUPERADMIN_PASSWORD` | Password used by the super-admin seed script |

### Optional or integration variables

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `FRONTEND_URL` | Allowed frontend origin and password-reset base URL |
| `EMAIL_HOST` | SMTP host, commonly `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP port, commonly `587` |
| `EMAIL_USER` | SMTP/Gmail account |
| `EMAIL_PASS` | Gmail app password |
| `EMAIL_FROM` | Sender name and address |

Example structure only; never commit real credentials:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/securecloud
GCP_PROJECT_ID=your-gcp-project-id
GCS_BUCKET_NAME=your-private-bucket
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
ENCRYPTION_KEY=replace-with-exactly-32-characters!!
SUPERADMIN_PASSWORD=ReplaceWithStrongPassword123!
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=you@example.com
EMAIL_PASS=your-gmail-app-password
EMAIL_FROM=SecureCloud <you@example.com>
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

> Security: rotate every real secret already placed in a tracked or shared `.env` file. Application Default Credentials, service-account keys, Gmail app passwords, JWT secrets, and encryption keys must not be committed to Git.

## Running the Application

Run the backend and frontend in separate terminals.

```powershell
# Terminal 1
cd .\securecloud-backend
npm run dev
```

```powershell
# Terminal 2
cd .\securecloud-frontend
npm run dev
```

Open `http://localhost:5173`.

For frontend-only production output:

```powershell
cd .\securecloud-frontend
npm run build
npm run preview
```

For a production backend process:

```powershell
cd .\securecloud-backend
npm start
```

## Super Admin Setup

Configure `SUPERADMIN_PASSWORD` in `securecloud-backend/.env`, then run:

```powershell
cd .\securecloud-backend
npm run create:superadmin
```

The seed script creates or verifies:

- Name: `admin98345`
- Email: `admin98345@securecloud.local`
- Role: `superadmin`
- Active: `true`
- Blocked: `false`
- `mustChangePassword`: `false`

Running the script again reports that the account exists and does not overwrite it.

## Application Routes

### Public frontend routes

| Route | Page |
|---|---|
| `/login` | Sign in |
| `/register` | Create account |
| `/forgot-password` | Request a reset email |
| `/reset-password/:token` | Choose a new password |

### Regular-user routes

| Route | Page |
|---|---|
| `/dashboard` | Storage overview and recent files |
| `/files` | File upload and file management |
| `/profile` | Profile details and password/profile-picture settings |
| `/notifications` | Security notification history |
| `/first-time-password-change` | First-login password replacement for admin-created accounts |

### Administrator routes

| Route | Page |
|---|---|
| `/admin/dashboard` | System statistics |
| `/admin/users` | User status, role, blocking, and storage management |
| `/admin/storage` | Storage allocation management |
| `/admin/support` | Support-ticket review |
| `/admin/audit-logs` | Audit-log viewer |
| `/admin/administrators` | Super-admin-only administrator management |

Administrators and super administrators are redirected away from regular-user routes. Admin-created accounts that require a first password change are sent to `/first-time-password-change`.

## API Reference

All API paths below are relative to `http://localhost:5000` unless deployed elsewhere.

### Health

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server status, timestamp, and uptime |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Get the current user |
| `PATCH` | `/api/auth/me` | Update current profile fields |
| `PATCH` | `/api/auth/change-password` | Change password using the current password |
| `POST` | `/api/auth/first-time-password-change` | Replace a forced first-login password |
| `POST` | `/api/auth/logout` | Logout endpoint |
| `POST` | `/api/auth/forgot-password` | Request a reset email |
| `POST` | `/api/auth/reset-password/:token` | Reset password using a valid token |

### Files

All file routes require authentication and `authorizeStorageAccess`. Blocked users receive `403` with `code: "STORAGE_BLOCKED"`.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/files` | Upload a file with form field `file` |
| `GET` | `/api/files` | List, paginate, search, filter, and sort files |
| `GET` | `/api/files/storage/usage` | Get storage-limit and usage values |
| `GET` | `/api/files/:id` | Get file metadata |
| `GET` | `/api/files/:id/download` | Download and decrypt a file |
| `PATCH` | `/api/files/:id/rename` | Change a file's display name |
| `DELETE` | `/api/files/:id` | Delete file from GCS and MongoDB |

The file route order in the server protects `/storage/usage` from being interpreted as a file ID.

### Profile

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/profile` | Get profile information |
| `GET` | `/api/users/profile-picture` | Get the authenticated user's profile picture |
| `POST` | `/api/users/profile-picture` | Upload a profile picture |
| `DELETE` | `/api/users/profile-picture` | Remove a profile picture |
| `GET` | `/api/admin/user/storage-info` | Get current storage information from the admin controller |

### Support tickets

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/support` | Create a support ticket |
| `GET` | `/api/support` | List the current user's tickets |
| `GET` | `/api/support/:id` | Get one of the current user's tickets |

### Security notifications

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/notifications` | List recent notifications |
| `GET` | `/api/notifications/unread-count` | Get unread notification count |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/dashboard` | Dashboard statistics |
| `GET` | `/api/admin/users` | Paginated/filterable users |
| `GET` | `/api/admin/users/:id` | User details |
| `PATCH` | `/api/admin/users/:id/status` | Block or unblock a user |
| `PATCH` | `/api/admin/users/:id/role` | Change a user's role |
| `PATCH` | `/api/admin/users/:id/storage` | Adjust additional storage |
| `GET` | `/api/admin/audit-logs` | Paginated audit logs |
| `GET` | `/api/admin/support` | All support tickets |
| `GET` | `/api/admin/support/:id` | One support ticket |
| `PATCH` | `/api/admin/support/:id/reply` | Reply to a ticket |
| `PATCH` | `/api/admin/support/:id/status` | Update ticket status |
| `PATCH` | `/api/admin/support/:id/storage` | Approve or reject storage |
| `GET` | `/api/admin/online-users` | Online/active-user data |

### Super administrator

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/superadmin/profile` | Super-admin profile |
| `GET` | `/api/superadmin/admins` | List administrator accounts |
| `POST` | `/api/superadmin/admins` | Create an administrator |
| `GET` | `/api/superadmin/admins/:id` | Administrator details |
| `PATCH` | `/api/superadmin/admins/:id/status` | Change administrator status |
| `DELETE` | `/api/superadmin/admins/:id` | Delete an administrator |
| `POST` | `/api/superadmin/admins/:id/reset-password` | Reset an administrator password |

## Data Models

| Model | Important fields |
|---|---|
| `User` | Name, email, password, role, active/blocked flags, block metadata, storage limit/usage/additional storage, profile picture, reset fields, recognized devices, active sessions |
| `File` | Owner, original and display names, GCS object name, MIME type, size, encryption IV/auth tag/algorithm, upload date |
| `SupportTicket` | User, category, subject, message, requested storage, status, admin reply, reviewer, decision metadata |
| `SecurityNotification` | User, type, title, message, severity, read state, metadata |
| `AuditLog` | Administrator, action, target user, details, timestamp |
| `LoginAttempt` | User, attempt timestamp, automatic TTL expiration |

The default user storage limit is `300 * 1024 * 1024` bytes (300 MiB). Additional storage is limited to 200 MiB, making 500 MiB the current maximum total allocation.

## Security

### File encryption

- Algorithm: AES-256-GCM
- Encryption key: exact 32 bytes from `ENCRYPTION_KEY`
- Initialization vector: random 16 bytes per upload
- Authentication tag: 16 bytes
- GCS object names use a timestamp and UUID
- Renaming changes only the display name
- Original filenames are retained in MongoDB
- Downloads stream through decryption and verify GCM integrity

### Authentication

- Passwords are hashed with bcrypt using 12 salt rounds
- JWTs expire after seven days
- Password reset tokens are random 32-byte values
- Only the SHA-256 hash of a reset token is stored
- Reset tokens expire after 15 minutes
- Generic reset responses reduce email-enumeration risk
- Password reuse prevention/history behavior is included in the user model

### HTTP and API security

- Helmet sets security headers
- CORS allows configured and approved localhost origins
- JSON and URL-encoded request bodies are limited to 10 MB
- Multer limits uploads to 10 MB
- File MIME types are validated
- Centralized error middleware avoids exposing internal details
- Unauthenticated and unauthorized operations receive explicit 401/403 responses
- Blocked users can access profile and account APIs but cannot access file storage APIs

### Blocked user behavior

A blocked user:

- Can sign in
- Can access profile/account pages
- Cannot upload, list, download, rename, or delete files
- Receives a clear blocked banner in the dashboard and file UI
- Receives the duplicate-safe `STORAGE_BLOCKED` toast through the Axios interceptor

## Storage and Quota Behavior

- Regular users receive 300 MiB on registration
- Storage usage is recorded as bytes
- Upload quota checks are performed atomically
- Storage usage increases after successful upload
- Storage usage decreases after successful deletion
- GCS cleanup is attempted if a database save fails
- Negative storage values are prevented
- Administrators can adjust additional storage in 50-MiB increments
- Maximum additional storage is 200 MiB
- Maximum total allocation is 500 MiB

### Rate limits

The implemented limits include:

| Scope | Limit |
|---|---|
| General user/admin/super-admin APIs | 500 requests per 15 minutes per user |
| Combined file/storage APIs | 300 requests per hour per user |
| Upload | 50 requests per hour per user |
| Download | 200 requests per hour per user |
| File list | 300 requests per hour per user |
| Delete | 100 requests per hour per user |
| Login | 10 attempts per 15 minutes per IP |
| Registration | 5 attempts per hour per IP |
| Forgot password | 3 requests per hour per IP |
| Reset password | 5 requests per 15 minutes per IP |

## Notifications and Real-Time Updates

The application creates security notifications for events such as:

- Storage allocation changes
- Login from a new or recognized device
- Repeated failed login attempts
- Password changes and password resets
- Password-reset requests
- Account blocks and unblocks
- First-time password changes

Notifications support:

- Unread counts
- Per-notification read state
- Mark one notification as read
- Mark all notifications as read
- Severity/type metadata
- Socket.IO delivery
- 30-second heartbeat updates

The frontend notification bell and notification history page consume the authenticated notification APIs.

## Support and Admin Workflows

Support ticket categories include:

- Storage Increase
- Upload Problem
- Account Problem
- Login Problem
- Other

A storage-increase ticket can request 50, 100, 150, or 200 MiB. Administrators can:

- List and filter tickets
- Open ticket details
- Add a reply
- Change status to open, in-progress, resolved, or rejected
- Approve or reject a storage request
- Record approval/rejection activity in the audit log

Ticket submissions are authenticated and duplicate submissions within 15 minutes are rejected.

## Scripts and Commands

### Backend

| Command | Purpose |
|---|---|
| `npm run dev` | Start the API with nodemon |
| `npm start` | Start the API with Node |
| `npm run create:superadmin` | Create or verify the root super administrator |
| `node scripts/migrateStorageQuota.js` | Apply quota migration to existing users |

### Frontend

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production bundle in `dist/` |
| `npm run preview` | Preview the production bundle |
| `npm run lint` | Run Oxlint |

## Production Considerations

Before deployment:

1. Use MongoDB Atlas or another managed MongoDB deployment.
2. Configure Google Cloud Storage credentials for the runtime environment.
3. Grant the runtime service account storage-object permissions.
4. Use a private GCS bucket.
5. Generate a new, strong 32-character JWT secret.
6. Generate a new, random 32-byte UTF-8 encryption key and preserve it securely.
7. Store secrets in Secret Manager or an equivalent secret provider.
8. Set `NODE_ENV=production`.
9. Set `FRONTEND_URL` to the deployed frontend origin.
10. Set `VITE_API_URL` to the deployed API base URL ending in `/api`.
11. Configure HTTPS for both applications.
12. Configure Gmail SMTP or migrate to a managed email provider.
13. Restrict CORS to known origins.
14. Back up MongoDB and maintain an encryption-key recovery process.
15. Monitor GCS, MongoDB, API, and Socket.IO health.

## Troubleshooting

### MongoDB connection failure

- Confirm MongoDB is running.
- Check `MONGODB_URI`.
- For Atlas, allow the application IP in the network access list.
- Verify database credentials and connection-string encoding.

### Google Cloud Storage failure

- Run `gcloud auth application-default login` locally.
- Confirm `GCP_PROJECT_ID` and `GCS_BUCKET_NAME`.
- Confirm the runtime identity can access the bucket.
- Confirm Cloud Storage is enabled.

### Invalid encryption key

`ENCRYPTION_KEY` must decode to exactly 32 bytes. Changing this value makes previously stored encrypted files unreadable.

### Frontend cannot reach the backend

- Confirm `VITE_API_URL=http://localhost:5000/api`.
- Restart Vite after changing frontend environment variables.
- Check that the backend is running on port `5000`.
- Check browser CORS and network errors.

### Reset email is not received

- Verify the SMTP variables.
- Use a Gmail app password rather than a normal account password.
- Check spam and backend logs.
- Confirm the reset link's frontend origin.

### Socket.IO notifications do not connect

- Confirm the frontend and backend ports.
- Confirm `VITE_API_URL` contains `/api` only in the API path; the frontend removes `/api` when creating the Socket.IO URL.
- Confirm a valid JWT is stored in `localStorage`.

## Testing Checklist

### Authentication

- [ ] Register a user and receive a JWT
- [ ] Sign in with valid credentials
- [ ] Reject duplicate email registration
- [ ] Reject invalid credentials
- [ ] Change password with the current password
- [ ] Complete a first-time password change
- [ ] Request and complete a password reset
- [ ] Confirm expired reset tokens are rejected

### Files

- [ ] Upload a file under 10 MB
- [ ] Reject files over 10 MB
- [ ] Reject unsupported MIME types
- [ ] Reject uploads beyond the 300-MiB default quota
- [ ] Search, filter, and sort files
- [ ] Download and open the original file contents
- [ ] Rename only the display name
- [ ] Delete and verify storage usage decreases
- [ ] Confirm a user cannot access another user's file

### Administration

- [ ] View dashboard statistics
- [ ] Search and paginate users
- [ ] Block and unblock a user
- [ ] Change a user role
- [ ] Increase and decrease storage allocation
- [ ] Approve and reject support storage requests
- [ ] Create and manage administrators as super admin
- [ ] Verify audit-log entries

### Blocked users

- [ ] Confirm a blocked user can sign in
- [ ] Confirm profile remains available
- [ ] Confirm file upload/list/download/rename/delete APIs return `STORAGE_BLOCKED`
- [ ] Confirm the blocked UI disables storage operations

### Frontend

- [ ] Run `npm run build`
- [ ] Run `npm run lint`
- [ ] Verify desktop, tablet, and mobile layouts
- [ ] Verify protected route redirects
- [ ] Verify Socket.IO connection and notification delivery

## License

The backend package metadata declares **ISC**. The repository does not include a root `LICENSE` file or an explicit license declaration for the frontend. If this project is intended for public distribution, add a root license file and confirm the licenses of any supplied assets and dependencies.
