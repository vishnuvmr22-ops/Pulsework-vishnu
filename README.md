# PulseWorks AI

Workspace task and operations dashboard built with Vite, React, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, Zod, and an Express 5 / MongoDB API with HttpOnly JWT cookie authentication and RBAC.

## Tech Stack

- **Frontend**: React 19, Vite 8 (JavaScript), React Router, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, Zod, Axios, `socket.io-client`
- **Backend**: Node.js (ES modules), Express 5, Mongoose (MongoDB), Socket.io, Zod, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `dotenv`, `multer`, `cloudinary`, `file-type`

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
| `SOCKET_RATE_LIMIT_PER_MIN` | Optional per-socket chat messages per minute limit | Defaults to `20` |
| `SOCKET_MAX_CONNECTIONS_PER_USER` | Optional max concurrent Socket.io connections per user | Defaults to `5` |
| `ACTIVITY_TTL_DAYS` | Optional MongoDB TTL retention window for activity records | Defaults to `30` |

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
| `GET` | `/api/activity` | Authenticated | List activity feed events newest first (paginated, max `limit=50`; scoped to own tasks for members, all for admins) |
| `GET` | `/api/chat/messages` | Authenticated | List workspace chat message history newest first (paginated, max `limit=50`) |

### Real-Time Activity Feed, Notifications & Workspace Chat (Socket.io)

- **Server & Transport**: `server.js` wraps Express `app` in `http.createServer(app)` and attaches Socket.io (`cors` restricted to `CLIENT_ORIGIN` with `credentials: true`, `maxHttpBufferSize` 16 KB, graceful `SIGINT`/`SIGTERM` shutdown). `app.js` stays free of port or socket bindings.
- **Socket Authentication**: Handshake middleware reads the `pw_token` HttpOnly cookie, verifies the JWT, loads the user from MongoDB, rejects missing/invalid/deleted users, enforces `SOCKET_MAX_CONNECTIONS_PER_USER`, and attaches only `{ id, name, role }` to `socket.data.user`.
- **Rooms & Privacy Rules**:
  - Every authenticated socket joins `user:<id>` and `workspace`; admins also join `admin`.
  - **Activity Feed**: Task creation, updates, status changes, deletions, attachment uploads/removals, AI summaries, and admin role changes persist to MongoDB (`Activity` with TTL index) and emit `activity:new` only to `user:<targetUserId>` and `admin` (via a single chained `.to(...)` emit). Members never receive other members' task activity.
  - **Personal Notifications**: `notification:new` is emitted strictly to `user:<id>` when an admin updates a user's role or modifies/deletes a member's task.
  - **Workspace Chat (`/chat`)**: Shared `workspace` room backed by MongoDB `Message` documents. Incoming messages are validated with Zod (`1–500` chars), stripped of HTML tags and control characters, rate-limited per socket (`SOCKET_RATE_LIMIT_PER_MIN`), and attributed strictly from `socket.data.user`.
- **Socket Events**:
  - `chat:send` (client → server, with acknowledgement callback `{ success, message }`)
  - `chat:message` (server → `workspace` room)
  - `activity:new` (server → `user:<targetUserId>` + `admin` room)
  - `notification:new` (server → `user:<id>` room)
- **Live Session Sync & UI**: Logging out or deleting a user disconnects all of that user's active sockets across tabs, and admin role changes immediately add/remove the `admin` room on live sockets. Frontend `SocketContext` connects only when logged in, renders all text strictly as plain JSX, and powers the `Navbar` `NotificationBell`, collapsible `ActivityFeedPanel` on `TasksPage`, status selector on `TaskCard`, and `/chat` `ChatPage`.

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

## Automated Tests, Coverage & Security Audit

### Running Backend Tests (`pulseworks-backend/`)

Integration tests use `Jest` (`--experimental-vm-modules`), `Supertest`, and `mongodb-memory-server` with isolated test placeholders (`tests/setup/jest.env.js`); `.env` loading is skipped whenever `NODE_ENV=test`, and a database connection guard ensures tests never connect to a development database.

```bash
cd pulseworks-backend

# Run both unit suites (node:test) and integration suites (Jest)
npm test

# Run only node:test unit suites (AI service & Socket.io server)
npm run test:unit

# Run only Jest + Supertest HTTP integration suites
npm run test:integration

# Watch mode for Jest integration suites
npm run test:watch

# Generate controller & middleware coverage report (70% minimum threshold)
npm run test:coverage
```

### What Is Tested

- **Unit suites (`node:test`)**:
  - `tests/ai.test.js`: OpenRouter prompt building, HTML/control-char stripping, workload limits, timeouts (`504`), provider error mapping (`429`/`502`/`503`), and `cleanText`.
  - `tests/socket.test.js`: Handshake cookie auth rejection (missing/tampered), valid connection, member vs. admin `activity:new` room isolation, Zod/HTML/length chat validation, server-side sender attribution, per-socket rate limiting, and per-user connection caps.
- **Integration suites (`Jest` + `Supertest` + `MongoMemoryServer`)**:
  - `tests/integration/auth.test.js`: Register (`201`, duplicate `409`, validation `400`, forced `member` role, no password returned), login (`200` `HttpOnly` cookie, no body token, identical generic `401` errors, 5-failure lockout), `/api/auth/me` (missing/valid/tampered/expired), and logout cookie clearing.
  - `tests/integration/tasks.test.js`: Task CRUD, pagination and priority/status filters, cached AI summary invalidation on patch, `400`/`401`/`404` handling, and mocked Cloudinary attachment uploads/deletes (valid PNG, fake `.png` magic-byte `400`, `>5 MB` `413`, 6th attachment rejection).
  - `tests/integration/rbac.test.js`: Cross-member `404` task isolation, member `403` on `/api/users`, admin full task/user listing, role updates, cascading user deletion (with mocked Cloudinary cleanup), and self-demote/self-delete `400` guards.
  - `tests/integration/security.test.js`: NoSQL `$`-key stripping, HTML `<script>` stripping, `>10 KB` JSON `413`, CSRF untrusted `Origin` `403`, CORS credentials headers, Helmet security headers, and `429` rate limiting.

### Dependency Audit Status

- **Frontend (`Frontend/`)**: `0` vulnerabilities (`npm audit` and `npm audit --omit=dev`) after running `npm audit fix`, moving `shadcn` CLI to `devDependencies`, and pinning `ws` via `overrides` (`^8.23.0`).
- **Backend (`pulseworks-backend/`)**: `0` runtime vulnerabilities (`npm audit --omit=dev`). `npm audit` reports `18` moderate dev-only findings (`glob` and `minimatch` inside `jest`), which are intentionally left unforced so `jest` is not downgraded; they never run in production.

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
