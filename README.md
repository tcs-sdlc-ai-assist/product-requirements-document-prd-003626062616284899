# Compliance Evidence Manager

A full-stack compliance management platform for tracking regulatory programs, policies, evidence artifacts, and policy exceptions. The application provides real-time notifications via SignalR, role-based access control, and a comprehensive dashboard for monitoring compliance posture.

> **License:** This project is private and proprietary.

---

## Tech Stack

| Layer       | Technology                          |
| ----------- | ----------------------------------- |
| Backend     | ASP.NET Core 8 (C#)                |
| Frontend    | Vite + React (JavaScript)          |
| Styling     | Tailwind CSS                        |
| Database    | SQLite                              |
| Real-time   | SignalR                             |
| Auth        | JWT Bearer (HS256)                  |

---

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/)
- npm (included with Node.js)

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd compliance-evidence-manager
```

### 2. Start the backend

```bash
cd backend
dotnet restore
dotnet run
```

The API server starts at **http://localhost:5000**.

### 3. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The dev server starts at **http://localhost:5173**. The Vite dev server proxies `/api` requests to the backend automatically.

---

## Default Credentials

The database is seeded with two users on first run:

| Email                    | Password      | Role              |
| ------------------------ | ------------- | ----------------- |
| `admin@example.com`      | `Admin123!`   | Admin             |
| `manager@example.com`    | `Manager123!` | ComplianceManager |

---

## API Documentation

Swagger UI is available in development mode at:

**http://localhost:5000/swagger**

Use the **Authorize** button in Swagger UI to paste a JWT obtained from the `POST /api/v1/auth/login` endpoint.

---

## Project Structure

```
├── backend/                        # ASP.NET Core 8 Web API
│   ├── Controllers/                # API controllers
│   │   ├── AuthController.cs       #   Authentication (login)
│   │   ├── ProgramsController.cs   #   Compliance programs CRUD
│   │   ├── PoliciesController.cs   #   Policies CRUD + versioning
│   │   ├── EvidenceController.cs   #   Evidence artifacts CRUD
│   │   ├── ExceptionsController.cs #   Policy exceptions + review workflow
│   │   ├── DashboardController.cs  #   Dashboard metrics
│   │   ├── AuditLogsController.cs  #   Audit log listing
│   │   ├── NotificationsController.cs # Notifications CRUD
│   │   └── ExportController.cs     #   CSV/PDF export
│   ├── Services/                   # Business logic layer
│   ├── Models/                     # EF Core entity models
│   ├── Dtos/                       # Request/response DTOs
│   ├── Data/                       # DbContext + seed data
│   │   ├── AppDbContext.cs
│   │   └── DbSeeder.cs
│   ├── Hubs/                       # SignalR hubs
│   │   └── NotificationHub.cs
│   ├── Properties/
│   │   └── launchSettings.json
│   ├── Program.cs                  # App entry point + middleware
│   ├── appsettings.json            # Configuration
│   └── ComplianceEvidenceApi.csproj
│
├── frontend/                       # Vite + React SPA
│   ├── src/
│   │   ├── pages/                  # Route-level page components
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProgramsPage.jsx
│   │   │   ├── PoliciesPage.jsx
│   │   │   ├── EvidencePage.jsx
│   │   │   └── ExceptionsPage.jsx
│   │   ├── components/             # Reusable UI components
│   │   │   ├── layout/             #   Header, Sidebar, Layout
│   │   │   ├── shared/             #   Button, Modal, DataTable, etc.
│   │   │   ├── evidence/           #   Evidence-specific components
│   │   │   └── exceptions/         #   Exception-specific components
│   │   ├── context/                # React context providers
│   │   │   ├── AuthContext.jsx     #   Authentication state
│   │   │   ├── ThemeContext.jsx    #   Dark/light theme
│   │   │   └── ToastContext.jsx    #   Toast notifications
│   │   ├── services/               # API client
│   │   │   └── api.js              #   Axios instance + interceptors
│   │   ├── App.jsx                 # Root component + routing
│   │   ├── main.jsx                # React entry point
│   │   └── index.css               # Tailwind directives + global styles
│   ├── public/                     # Static assets
│   ├── index.html                  # HTML entry point
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.cjs
│   └── postcss.config.cjs
│
└── contract/
    └── API_CONTRACT.md             # Shared API contract (source of truth)
```

---

## Environment Variables

### Backend

Configuration is managed via `appsettings.json` and can be overridden with environment variables. See `backend/.env.example` for the full list.

| Variable                       | Description                        | Default                          |
| ------------------------------ | ---------------------------------- | -------------------------------- |
| `ConnectionStrings__Default`   | SQLite connection string           | `Data Source=compliance.db`      |
| `Jwt__Secret`                  | JWT signing secret (≥ 32 chars)    | *(set in appsettings.json)*      |
| `Jwt__Issuer`                  | JWT issuer claim                   | `ComplianceEvidenceApi`          |
| `Jwt__Audience`                | JWT audience claim                 | `ComplianceEvidenceApp`          |
| `Jwt__ExpiresMinutes`          | Token expiration in minutes        | `60`                             |
| `Cors__AllowedOrigins`         | Comma-separated allowed origins    | `http://localhost:5173`          |
| `ASPNETCORE_ENVIRONMENT`       | Runtime environment                | `Development`                    |

### Frontend

| Variable       | Description                          | Default                     |
| -------------- | ------------------------------------ | --------------------------- |
| `VITE_API_URL` | Backend API base URL (no trailing /) | `http://localhost:5000`     |

---

## Key Features

- **Programs & Policies** — Create and manage compliance programs with nested policies and version history
- **Evidence Management** — Upload and track evidence artifacts linked to policies
- **Exception Workflow** — Request, review, and approve/reject policy exceptions with full audit trail
- **Dashboard** — Real-time compliance metrics and status overview
- **Audit Logging** — Automatic tracking of all user actions
- **Real-time Notifications** — SignalR-powered alerts for exception reviews and status changes
- **CSV/PDF Export** — Export compliance data for reporting
- **Role-based Access** — Admin, ComplianceManager, Auditor, and Viewer roles
- **Dark Mode** — Toggle between light and dark themes
