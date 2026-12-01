# PulseWorks AI

Workspace task and operations dashboard built with Vite, React, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, and Zod.

## Tech Stack

- **Frontend**: React 19, Vite 8 (JavaScript), Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, Zod, Axios
- **Backend**: Node.js (ES modules), Express 5, Mongoose (MongoDB), Zod, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `dotenv`, `multer`, `cloudinary`, `file-type`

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
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Start the backend API:
   ```bash
   # Development (auto-reloads on file changes)
   npm run dev

   # Production
   npm start
   ```
5. Test endpoints without a UI using `curl` or VS Code REST Client with `pulseworks-backend/requests.http`.

### Backend Environment Variables

| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `PORT` | HTTP port for the Express server | `5000` |
| `MONGO_URI` | MongoDB connection string (local or Atlas) | `mongodb://127.0.0.1:27017/pulseworks` |
| `CLIENT_ORIGIN` | Comma-separated CORS allowlist (no `*`) | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads | `<your-cloud-name>` |
| `CLOUDINARY_API_KEY` | Cloudinary API key for server-side uploads | `<your-api-key>` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (keep private in `.env`) | `<your-api-secret>` |

### Backend API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check returning status, `env`, and `timestamp` |
| `GET` | `/api/users` | List users (paginated; `password` never returned) |
| `POST` | `/api/users` | Create a user (`bcryptjs` password hash, `409` on duplicate email) |
| `GET` | `/api/tasks` | List tasks (`?page=1&limit=10&priority=&status=`, max `limit=50`) |
| `POST` | `/api/tasks` | Create a validated, sanitized task |
| `GET` | `/api/tasks/:id` | Get a single task by ObjectId |
| `PATCH` | `/api/tasks/:id` | Partially update a task (whitelisted fields only) |
| `DELETE` | `/api/tasks/:id` | Delete a task by ObjectId (and its Cloudinary attachments) |
| `POST` | `/api/tasks/:id/attachments` | Upload an image attachment (`file` field, max 5 MB, JPEG/PNG/WebP/GIF, max 5 per task) to Cloudinary and save its HTTPS URL |
| `DELETE` | `/api/tasks/:id/attachments/:attachmentId` | Delete an attachment from Cloudinary and remove it from the task |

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
│       └── ...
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
        │   ├── taskController.js
        │   └── userController.js
        ├── middleware/
        │   ├── errorHandler.js
        │   ├── rateLimiter.js
        │   ├── sanitize.js
        │   ├── upload.js
        │   └── validate.js
        ├── models/
        │   ├── Task.js
        │   └── User.js
        ├── routes/
        │   ├── healthRoutes.js
        │   ├── taskRoutes.js
        │   └── userRoutes.js
        └── schemas/
            ├── taskSchema.js
            └── userSchema.js
```

## Day 1 Checklist

- [x] Repository initialized with `.gitignore` (excluding `.env`, `node_modules`, `dist`) and `Frontend/.env.example`
- [x] `SystemBanner` reading `VITE_APP_NAME` and `VITE_APP_ENV` via `import.meta.env` with `info` / `warning` / `success` variants
- [x] Responsive dashboard shell (`DashboardLayout`, `Navbar`, `Sidebar`, `TaskCard`) and Quick Actions `Button` variants
- [x] `TaskForm` with client-side Zod validation (`taskSchema`) via `react-hook-form` and `@hookform/resolvers`
