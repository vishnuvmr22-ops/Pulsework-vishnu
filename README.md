# PulseWorks AI

Workspace task and operations dashboard built with Vite, React, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, Zod, and an Express 5 / MongoDB API with HttpOnly JWT cookie authentication and RBAC.

## Tech Stack

- **Frontend**: React 19, Vite 8 (JavaScript), React Router, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, Zod, Axios
- **Backend**: Node.js (ES modules), Express 5, Mongoose (MongoDB), Zod, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `dotenv`, `multer`, `cloudinary`, `file-type`

## Frontend Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd pulseworks-ai
   ```
2. Navigate to the frontend directory and install dependencies:
   ```bash
   cd Frontend
   npm install
   ```
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Backend Setup (`pulseworks-backend/`)

1. Make sure MongoDB (`mongod`) is running locally (default `mongodb://127.0.0.1:27017/pulseworks`), or prepare a MongoDB Atlas URI.
2. Navigate to the backend directory and install dependencies:
   ```bash
   cd pulseworks-backend
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your own private configuration values:
   ```bash
   cp .env.example .env
   ```
   Generate a strong `JWT_SECRET` (at least 32 characters) locally:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
4. Seed the initial admin account (idempotent; also assigns any ownerless tasks to the admin):
   ```bash
   npm run seed:admin
   ```
5. Start the backend API:
   ```bash
   # Development (auto-reloads on file changes)
   npm run dev

   # Production
   npm start
   ```
6. Test endpoints without a UI using `curl` or VS Code REST Client with `pulseworks-backend/requests.http`.

### Backend Environment Variables

| Variable | Description | Example / Notes |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `PORT` | HTTP port for the Express server | `5000` |
| `MONGO_URI` | MongoDB connection string (local or Atlas) | `mongodb://127.0.0.1:27017/pulseworks` |
| `CLIENT_ORIGIN` | Comma-separated CORS/Origin allowlist (no `*`) | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads | `<your-cloud-name>` |
| `CLOUDINARY_API_KEY` | Cloudinary API key for server-side uploads | `<your-api-key>` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (keep private in `.env`) | `<your-api-secret>` |
| `JWT_SECRET` | Secret used to sign/verify JWTs (min 32 chars, keep private) | `<generate-locally>` |
| `JWT_EXPIRES_IN` | JWT and auth cookie lifetime (defaults to `1d`) | `1d` |
| `SEED_ADMIN_NAME` | Optional display name used by `npm run seed:admin` | `<admin-name>` |
| `SEED_ADMIN_EMAIL` | Optional email used by `npm run seed:admin` | `<admin-email>` |
| `SEED_ADMIN_PASSWORD` | Optional password (min 8 chars) used by `npm run seed:admin` | `<keep-private>` |

### Authentication & Security Flow

- **HttpOnly Cookie Auth**: `/api/auth/register` and `/api/auth/login` sign a JWT containing only `{ id, role }` and store it in the `pw_token` cookie (`httpOnly: true`, `secure: true` in production, `sameSite: "lax"`, `path: "/"`, `maxAge` matching `JWT_EXPIRES_IN`). Tokens are never returned in JSON response bodies or stored in `localStorage`.
- **Registration & Login Hardening**: Registration strips unknown fields and forces `role: "member"`. Login uses a dummy `bcryptjs` compare when an email is absent/locked, returns a generic `401 Invalid email or password`, enforces `authRateLimiter` (10 requests per 15 minutes per IP), and locks an account for 15 minutes after 5 failed password attempts.
- **Session Verification & Logout**: `protect` verifies `pw_token` and reloads the user from MongoDB (rejecting deleted users with `401`). `GET /api/auth/me` returns the current user; `POST /api/auth/logout` clears `pw_token`.
- **CORS & CSRF Defense**: CORS allows `credentials: true` for exact `CLIENT_ORIGIN` entries only, and `verifyRequestOrigin` rejects `POST`, `PATCH`, `PUT`, and `DELETE` browser requests with an untrusted `Origin`/`Referer` (`403`), while allowing non-browser clients without `Origin`.
- **Frontend Auth & Route Guards**: `AuthContext` checks `/api/auth/me` on startup, Axios `backendClient` enables `withCredentials: true` and redirects to `/login` on unexpected `401` responses, `ProtectedRoute` guards workspace pages, and `AdminRoute` guards `/admin/users`.

### RBAC Rules (`member` vs `admin`)

- **Members (`role: "member"`)**:
  - Can create tasks (`owner` is always set from `req.user`, never from the request body).
  - Can list, view, update, delete, and manage attachments only on tasks they own; accessing another user's task returns `404`.
  - Receive `403` on `/api/users` endpoints and are redirected with a `"Not allowed"` notice if visiting `/admin/users`.
- **Admins (`role: "admin"`)**:
  - Can list, view, update, delete, and manage attachments on all tasks across the workspace.
  - Can manage users at `/api/users` and `/admin/users` (list users, change roles between `member` and `admin`, and delete users along with their tasks and Cloudinary attachments).
  - Cannot change their own role or delete their own account (`400`).

### Backend API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check returning status, `env`, and `timestamp` |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register a `member` account and set `pw_token` cookie |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate user, apply lockout rules, and set `pw_token` cookie |
| `POST` | `/api/auth/logout` | Public | Clear `pw_token` cookie |
| `GET` | `/api/auth/me` | Authenticated | Return the current logged-in user |
| `GET` | `/api/users` | Admin only | List users (paginated; `password` never returned) |
| `PATCH` | `/api/users/:id/role` | Admin only | Update a user's role (`member` or `admin`; self-change blocked) |
| `DELETE` | `/api/users/:id` | Admin only | Delete a user, their tasks, and Cloudinary attachments (self-delete blocked) |
| `GET` | `/api/tasks` | Authenticated | List tasks (`?page=1&limit=10&priority=&status=`, max `limit=50`; scoped to `owner` for members) |
| `POST` | `/api/tasks` | Authenticated | Create a validated, sanitized task owned by `req.user` |
| `GET` | `/api/tasks/:id` | Authenticated | Get a task by ObjectId (own task for members, any for admins) |
| `PATCH` | `/api/tasks/:id` | Authenticated | Partially update a task (whitelisted fields, own task for members) |
| `DELETE` | `/api/tasks/:id` | Authenticated | Delete a task and its Cloudinary attachments (own task for members) |
| `POST` | `/api/tasks/:id/attachments` | Authenticated | Upload an image attachment (`file` field, max 5 MB, JPEG/PNG/WebP/GIF, max 5 per task) |
| `DELETE` | `/api/tasks/:id/attachments/:attachmentId` | Authenticated | Delete an attachment from Cloudinary and remove it from the task |

### Task Attachment Uploads

- **Validation & Limits**: Accepts a single image (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) up to **5 MB** per upload and up to **5 attachments per task**, verified by both MIME type and buffer magic bytes (`file-type`).
- **Storage & Security**: Streams validated buffers directly to Cloudinary (`pulseworks/tasks`) and persists only the `https://` `secure_url`, `publicId`, sanitized `originalName`, `size`, `mimeType`, and `uploadedAt` in MongoDB. Upload routes use a dedicated rate limiter (`15` requests / 15 min), and Helmet CSP allows `https://res.cloudinary.com` images.
- **Frontend UI**: `TaskCard` provides client-side size/type validation, upload progress bar, inline errors, lazy-loaded Cloudinary image thumbnails, and per-attachment removal.

## Frontend Environment Variables

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_APP_NAME` | Application name shown in the system banner and config | `PulseWorks AI` |
| `VITE_APP_ENV` | Current runtime environment label | `development` |
| `VITE_API_URL` | Base URL for backend API requests | `http://localhost:5000` |
| `VITE_EXTERNAL_API_URL` | Base URL for external sample tasks feed | `https://jsonplaceholder.typicode.com` |

> Never commit a real `.env` file. `.env` and `.env.*` (except `!.env.example`) are excluded in `.gitignore`.

## Folder Structure

```text
pulseworks-ai/
├── .gitignore
├── README.md
├── Frontend/
│   ├── .env.example
│   ├── components.json
│   ├── eslint.config.js
│   ├── index.html
│   ├── jsconfig.json
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── lib/
│       ├── pages/
│       ├── schemas/
│       └── services/
└── pulseworks-backend/
    ├── .env.example
    ├── package.json
    ├── requests.http
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        │   ├── cloudinary.js
        │   ├── db.js
        │   └── env.js
        ├── controllers/
        │   ├── authController.js
        │   ├── taskController.js
        │   └── userController.js
        ├── middleware/
        │   ├── auth.js
        │   ├── errorHandler.js
        │   ├── rateLimiter.js
        │   ├── sanitize.js
        │   ├── upload.js
        │   └── validate.js
        ├── models/
        │   ├── Task.js
        │   └── User.js
        ├── routes/
        │   ├── authRoutes.js
        │   ├── healthRoutes.js
        │   ├── taskRoutes.js
        │   └── userRoutes.js
        ├── schemas/
        │   ├── authSchema.js
        │   ├── taskSchema.js
        │   └── userSchema.js
        └── scripts/
            └── seedAdmin.js
```
