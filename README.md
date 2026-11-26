# PulseWorks AI

Workspace task and operations dashboard built with Vite, React, Tailwind CSS v4, shadcn/ui (`base-nova`), React Hook Form, and Zod.

## Tech Stack

- **Framework**: React 19 + Vite 8 (JavaScript)
- **Styling & UI**: Tailwind CSS v4 (`@tailwindcss/vite`), shadcn/ui (`base-nova` preset), `@base-ui/react`, `class-variance-authority`, `lucide-react`, `@fontsource-variable/geist`
- **Forms & Validation**: `react-hook-form`, `@hookform/resolvers`, `zod`
- **HTTP Client**: `axios`

## Setup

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

## Environment Variables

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
└── Frontend/
    ├── .env.example
    ├── components.json
    ├── eslint.config.js
    ├── index.html
    ├── jsconfig.json
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── SystemBanner.jsx
        │   ├── TaskCard.jsx
        │   ├── TaskForm.jsx
        │   ├── layout/
        │   │   ├── DashboardLayout.jsx
        │   │   ├── Navbar.jsx
        │   │   └── Sidebar.jsx
        │   └── ui/
        │       ├── button.jsx
        │       ├── input.jsx
        │       ├── label.jsx
        │       └── table.jsx
        ├── lib/
        │   ├── env.js
        │   └── utils.js
        └── schemas/
            └── taskSchema.js
```

## Day 1 Checklist

- [x] Repository initialized with `.gitignore` (excluding `.env`, `node_modules`, `dist`) and `Frontend/.env.example`
- [x] `SystemBanner` reading `VITE_APP_NAME` and `VITE_APP_ENV` via `import.meta.env` with `info` / `warning` / `success` variants
- [x] Responsive dashboard shell (`DashboardLayout`, `Navbar`, `Sidebar`, `TaskCard`) and Quick Actions `Button` variants
- [x] `TaskForm` with client-side Zod validation (`taskSchema`) via `react-hook-form` and `@hookform/resolvers`
