# Compliance Evidence Manager — Frontend

The single-page application for the Compliance Evidence Manager, built with Vite, React, and Tailwind CSS.

---

## Available Scripts

| Command             | Description                                      |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start the Vite dev server on http://localhost:5173 |
| `npm run build`     | Build for production into `dist/`                |
| `npm run preview`   | Preview the production build locally             |

---

## Environment Variables

Create a `.env` file in this directory (a working default is already provided):

| Variable       | Description                          | Default                 |
| -------------- | ------------------------------------ | ----------------------- |
| `VITE_API_URL` | Backend API base URL (no trailing /) | `http://localhost:5000` |

The Vite dev server also proxies `/api` requests to the backend (configured in `vite.config.js`), so the app works out of the box without a separate `.env` file.

---

## Component Structure

```
src/
├── pages/                          # Route-level page components
│   ├── LandingPage.jsx             #   Public landing / marketing page
│   ├── LoginPage.jsx               #   Authentication form
│   ├── DashboardPage.jsx           #   Compliance metrics overview
│   ├── ProgramsPage.jsx            #   Programs list + CRUD
│   ├── PoliciesPage.jsx            #   Policies list + versioning
│   ├── EvidencePage.jsx            #   Evidence artifacts list + upload
│   └── ExceptionsPage.jsx          #   Policy exceptions + review workflow
│
├── components/
│   ├── layout/                     # App shell
│   │   ├── Header.jsx              #   Top navigation bar
│   │   ├── Sidebar.jsx             #   Side navigation menu
│   │   └── Layout.jsx              #   Page layout wrapper
│   │
│   ├── shared/                     # Reusable UI primitives
│   │   ├── Alert.jsx               #   Alert / banner messages
│   │   ├── Button.jsx              #   Button with variants
│   │   ├── Card.jsx                #   Content card container
│   │   ├── DataTable.jsx           #   Sortable data table
│   │   ├── EmptyState.jsx          #   Empty list placeholder
│   │   ├── FormField.jsx           #   Form input wrapper
│   │   ├── LoadingSpinner.jsx      #   Loading indicator
│   │   ├── Modal.jsx               #   Dialog / modal overlay
│   │   ├── Pagination.jsx          #   Page navigation controls
│   │   ├── ProtectedRoute.jsx      #   Auth-guarded route wrapper
│   │   ├── SearchBar.jsx           #   Search input
│   │   ├── Skeleton.jsx            #   Loading skeleton placeholder
│   │   ├── StatusBadge.jsx         #   Colored status indicator
│   │   ├── Tabs.jsx                #   Tab navigation
│   │   └── Toast.jsx               #   Toast notification
│   │
│   ├── evidence/
│   │   └── EvidenceUploadModal.jsx #   Evidence file upload dialog
│   │
│   └── exceptions/
│       └── ExceptionReviewDrawer.jsx # Exception review side panel
│
├── context/                        # React context providers
│   ├── AuthContext.jsx             #   Authentication state + token management
│   ├── ThemeContext.jsx            #   Dark / light theme toggle
│   └── ToastContext.jsx            #   Toast notification state
│
├── services/
│   └── api.js                      #   Axios instance with auth interceptors
│
├── App.jsx                         #   Root component + React Router config
├── main.jsx                        #   Application entry point
└── index.css                       #   Tailwind directives + global styles
```

---

## Key Libraries

| Package                  | Purpose                        |
| ------------------------ | ------------------------------ |
| `react-router-dom`       | Client-side routing            |
| `axios`                  | HTTP client                    |
| `recharts`               | Dashboard charts               |
| `@microsoft/signalr`     | Real-time notifications        |
| `clsx`                   | Conditional CSS class names    |
| `prop-types`             | Runtime prop validation        |
| `tailwindcss`            | Utility-first CSS framework    |
