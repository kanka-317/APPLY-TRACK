# ApplyTrack

ApplyTrack is a full-stack MERN web application that helps students organize job and internship applications, track upcoming deadlines, and manage interview stages in one place instead of losing updates across emails and spreadsheets.

---

## Features

- **Cookie-Based Authentication**: Register, log in, log out, and persist sessions across page refreshes via signed `HS256` JWTs stored in `httpOnly` cookies (`SameSite=Lax`) and `bcryptjs` password hashing.
- **Application CRUD**: Create, view, edit, and delete applications with `company`, `role`, `link`, `status` (`Wishlist`, `Applied`, `OA`, `Interview`, `Offer`, `Rejected`), `appliedDate`, `deadline`, and `notes`.
- **Per-User Ownership & Authorization**: All queries are scoped to the authenticated user; single-record endpoints distinguish malformed IDs (`400`), unauthenticated requests (`401`), cross-user access (`403`), and missing records (`404`).
- **Dashboard & 7-Day Deadlines**: Displays total and clickable per-status counts alongside an **Upcoming Deadlines** panel highlighting applications due within the next 7 days.
- **Filter, Search & Sort**: Filter by status (via dropdown or clicking stat cards), search by `company` or `role` (debounced, regex-safe), and sort by newest, oldest, or `deadline` (keeping applications without deadlines at the bottom).
- **List & Kanban Board Views**: Update statuses inline via dropdowns in List view or via HTML5 drag-and-drop and per-card dropdowns in the 6-column Kanban board.
- **Dual-Side Validation & Resilient UI**: Zod v4 schemas and central JSON error handling on the backend paired with inline form validation, loading spinners, empty states, retryable error banners, and responsive mobile layouts on the frontend.

---

## Tech Stack

- **Frontend**: React (`^19.3.1`), Vite (`^8.4.4`), React Router (`^7.18.8`), Axios (`^1.22.0`), CSS
- **Backend**: Node.js, Express (`^5.3.0`), MongoDB + Mongoose (`^9.13.6`), Zod (`^4.6.7`), `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `cookie-parser`, `dotenv`
- **Testing**: Jest (`^30.5.2`), Supertest (`^7.3.2`), `mongodb-memory-server` (`^12.0.0`)

---

## Architecture

```mermaid
flowchart LR
    Client["React Client (Vite + React Router + Axios withCredentials)"]
    API["Express 5 API (Helmet, CORS, RateLimit, CookieParser)"]
    Auth["/api/auth (Zod + bcryptjs + JWT httpOnly Cookie)"]
    Apps["/api/applications (protect + Zod + Ownership Check)"]
    Health["/api/health"]
    ErrorMW["Central Error Handler (400 / 401 / 403 / 404 / 409 / 429 / 500)"]
    Models["Mongoose Models (User, Application)"]
    DB[("MongoDB / Atlas")]

    Client -->|"HTTP + httpOnly Cookie"| API
    API --> Auth
    API --> Apps
    API --> Health
    Auth --> Models
    Apps --> Models
    Models --> DB
    Auth -->|"next(err)"| ErrorMW
    Apps -->|"next(err)"| ErrorMW
```

### Project Structure

```text
APPLY TRACK/
├── client/
│   ├── src/
│   │   ├── components/   # Layout, ProtectedRoute, StatsOverview, UpcomingDeadlines, FilterBar, ApplicationList, KanbanBoard, Modal, ApplicationModal, ConfirmDeleteModal
│   │   ├── context/      # AuthContext (session rehydration via /api/auth/me)
│   │   ├── hooks/        # useAuth, useApplications, useHealthCheck
│   │   ├── pages/        # LoginPage, RegisterPage, DashboardPage
│   │   ├── services/     # api.js (Axios + error normalizer), authService.js, applicationService.js
│   │   └── utils/        # authValidation.js, applicationHelpers.js
│   └── .env.example
├── server/
│   ├── config/           # db.js, jwt.js
│   ├── controllers/      # authController.js, applicationController.js
│   ├── middleware/       # auth.js, errorHandler.js, rateLimit.js, validate.js, applicationValidator.js
│   ├── models/           # User.js, Application.js
│   ├── routes/           # healthRoutes.js, authRoutes.js, applicationRoutes.js
│   ├── tests/            # setup.js (MongoMemoryServer), auth.test.js, applications.test.js
│   ├── app.js            # Express app (exported without listen for Supertest)
│   ├── server.js         # Entry point (loads .env, connects DB, listens)
│   └── .env.example
└── docs/
    └── MANUAL_TESTING.md # Step-by-step manual UI QA checklist
```

### Key API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and MongoDB connection status |
| `POST` | `/api/auth/register` | Public (rate-limited) | Create account and set `httpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate user and set `httpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Protected | Return current user from cookie |
| `GET` | `/api/applications/stats` | Protected | Status counts + next 7 days deadlines |
| `GET` | `/api/applications` | Protected | List owned apps (`?status=&search=&sort=`) |
| `POST` | `/api/applications` | Protected | Create application |
| `GET` | `/api/applications/:id` | Protected (owner) | Get single application |
| `PATCH` | `/api/applications/:id` | Protected (owner) | Update fields or status |
| `DELETE` | `/api/applications/:id` | Protected (owner) | Delete application |

---

## Setup

### Prerequisites
- **Node.js** `>= 20` (developed on `v24.15.0`)
- **MongoDB** (local MongoDB Community Server on `127.0.0.1:27017` or a MongoDB Atlas cluster)

> **Windows PowerShell note:** If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` and `npx.cmd` instead of `npm` / `npx`.

### 1. Install Dependencies

```powershell
cd server
npm.cmd install

cd ..\client
npm.cmd install
```

### 2. Configure Environment Variables

Copy the example templates to `.env` in both `/server` and `/client` (both `.env` files are ignored by `.gitignore`):

```powershell
copy server\.env.example server\.env
copy client\.env.example client\.env
```

**`server/.env`**

| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `PORT` | Express API port | `5000` |
| `MONGO_URI` | Local MongoDB or Atlas SRV connection URI | `mongodb://127.0.0.1:27017/applytrack` |
| `JWT_SECRET` | Random secret key for signing JWTs | Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token & cookie lifetime | `7d` |
| `CLIENT_URL` | Allowed frontend CORS origin | `http://localhost:5173` |

> **Atlas on Windows note:** `server/config/db.js` automatically falls back to `8.8.8.8` / `1.1.1.1` for `mongodb+srv://` lookups if Node's DNS resolver reports only loopback (`127.0.0.1`).

**`client/.env`**

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for Axios requests | `http://localhost:5000/api` |

---

## Run Instructions

Start the backend and frontend in separate terminals:

```powershell
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm.cmd run dev
```

```powershell
# Terminal 2 — Frontend Client (http://localhost:5173)
cd client
npm.cmd run dev
```

Open **`http://localhost:5173`** in your browser (keep `localhost` consistent with `CLIENT_URL` so `httpOnly` cookies attach properly).

---

## Test Instructions

### Automated Backend Integration Tests (Jest + Supertest + `MongoMemoryServer`)

```powershell
cd server
npm.cmd test
```

- Runs `jest --runInBand` with isolated test env variables (`server/tests/setup.js`), leaving your `.env` / Atlas database untouched.
- Covers registration, login, logout, `/me`, rate limiting (`429`), application CRUD, cross-user `403` ownership protection, `400` validation/ID errors, `404` missing records, filtering/searching/sorting, `/stats`, and Mongoose model URL validation (`18/18` tests passing).
- On Windows machines where Application Control blocks cached binaries in `node_modules/.cache`, `tests/setup.js` automatically detects the local `Program Files\MongoDB\Server\*\bin\mongod.exe` binary.

### Frontend Production Build Check

```powershell
cd client
npm.cmd run build
```

### Manual UI Workflow Testing

Follow the step-by-step checklist in **[docs/MANUAL_TESTING.md](docs/MANUAL_TESTING.md)** covering authentication persistence, client/server validation, 7-day deadlines, search/filter/sort, List & Kanban status updates, deletion confirmation, cross-user isolation, offline error recovery, and mobile responsiveness.

---

## Screenshots

> Add screenshots captured from your running app into `docs/screenshots/` and replace or uncomment the placeholders below:

- **Login & Registration Flow** — `![Login Page](docs/screenshots/login.png)` *(Placeholder: add screenshot of `/login` showing validation/auth card)*
- **Dashboard & Upcoming Deadlines (List View)** — `![Dashboard List View](docs/screenshots/dashboard-list.png)` *(Placeholder: add screenshot of status count cards, 7-day deadlines, and applications table)*
- **Kanban Board View** — `![Kanban Board](docs/screenshots/kanban-board.png)` *(Placeholder: add screenshot of the 6-column status board)*
- **Add / Edit Application Modal** — `![Application Modal](docs/screenshots/add-modal.png)` *(Placeholder: add screenshot of the Add/Edit modal with validation)*

---

## Known Limitations

- **In-memory rate limiting**: `server/middleware/rateLimit.js` tracks per-IP attempt counters in process memory. This protects a single backend instance, while multi-instance horizontal scaling would require a shared store such as Redis.
- **No email verification or password reset**: Accounts activate immediately upon registration, and forgot-password / email deadline reminders are not implemented in v1.
- **Same-site cookie assumption (`sameSite: 'lax'`)**: Works seamlessly for local development (`localhost:5173` → `localhost:5000`) and same-site/proxied production deployments; hosting frontend and backend on separate public domains requires configuring cross-site cookies (`sameSite: 'none'` + `secure: true`) or routing `/api` behind a single origin proxy.
- **Manual E2E UI verification**: Automated tests cover the Express + Mongoose API via Jest and Supertest, while React UI workflows rely on Vite build checks and the manual QA checklist in `docs/MANUAL_TESTING.md` rather than headless Playwright/Cypress suites.
- **Mobile drag-and-drop**: Because touch browsers do not consistently fire HTML5 drag-and-drop events, mobile and keyboard users move Kanban cards via the per-card status dropdown.

---

## AI Development with Code0

### 1. Monorepo Scaffold & MongoDB Atlas DNS Configuration
- **What I asked Code0:** Scaffold `/server` and `/client` with Express, Mongoose, Helmet, CORS, cookie-parser, Vite React, central error handling, `/api/health`, and configure my MongoDB Atlas `mongodb+srv://` URI.
- **How it helped:** Set up the separated `app.js`/`server.js` architecture (for Supertest portability), normalized central error middleware (`CastError`, `ValidationError`, `11000`, JWT), and diagnosed why Node v24 on Windows threw `querySrv ECONNREFUSED` (`dns.getServers()` returning only `['127.0.0.1']`), adding a targeted fallback to `8.8.8.8` / `1.1.1.1` in `server/config/db.js`.
- **What I verified:** Confirmed `server/.env` stays excluded by `.gitignore`, verified `/api/health` returned `200`, and tested live Atlas connectivity (`Atlas ping: {"ok":1}` on the `applytrack` database).
- **Outcome:** Clean monorepo foundation and working Atlas connection with zero secrets committed.

### 2. Cookie-Based Auth Flow & Session Persistence
- **What I asked Code0:** Build `User` registration/login/logout/`me` endpoints with bcrypt hashing and `httpOnly` JWT cookies, then build React `AuthContext`, protected routes, Axios error handling, and validated forms.
- **How it helped:** Implemented `User` pre-save hashing with `toJSON` password stripping, Zod v4 validation, `AuthContext` rehydrating sessions via `/api/auth/me` on mount (waiting on `authLoading` before redirecting), and normalized Axios error extraction.
- **What I verified:** Checked `201` registration (`HttpOnly` cookie, `$2b$` hash in MongoDB), `409` duplicate email, `401` invalid credentials and unauthenticated `/me`, CORS headers, client validation assertions, and `vite build`.
- **Outcome:** End-to-end authentication that persists cleanly across browser refreshes without storing JWTs in `localStorage`.

### 3. Applications CRUD, Ownership Checks & Responsive Dashboard UI
- **What I asked Code0:** Build the `Application` model, ownership-enforced CRUD, status filter, company/role search, deadline sort, `/stats` (status counts + next 7 days deadlines), and responsive List + Kanban UI with Add/Edit/Delete modals.
- **How it helped:** Created `findOwnedApplication` (`400`/`403`/`404` checks), regex-escaped search (`C++`), MongoDB aggregation sorting `null` deadlines last, UTC-anchored 7-day deadline queries, optimistic status updates, and responsive desktop/mobile components.
- **What I verified:** Tested cross-user `403` isolation, `deadline_asc`/`deadline_desc` ordering, `stats` 7-day boundary accuracy, UTC date formatting helpers, and the full client production bundle (`102` modules).
- **Outcome:** Complete student application workspace with both List dropdown and Kanban Board status updates.

### 4. Jest + Supertest Suite & PR/Security Review
- **What I asked Code0:** Write Jest + Supertest tests with `MongoMemoryServer`, document manual UI test steps, and review the whole codebase as a PR and Security reviewer to fix the top issues.
- **How it helped:** Resolved Windows Application Control blocking the cached `mongod` binary (`findSystemMongod`) and MongoDB Node driver v7's Jest dynamic `import('os')` handshake failure (`runtimeAdapters: { os }`), wrote 18 integration tests + `docs/MANUAL_TESTING.md`, and applied targeted fixes for auth rate limiting (`429`), `HS256` JWT pinning, 72-char bcrypt password limits, `http/https` link sanitization, `useApplications` async race guards, and shared `Modal` / error helpers.
- **What I verified:** Re-ran `npm.cmd test` (`2` suites, `18/18` passing in `4.55s`), `npm.cmd run build` (`103` modules in `177ms`), and `getSafeExternalUrl` XSS checks after all fixes.
- **Outcome:** Verified automated test suite, reproducible manual QA guide, and hardened codebase.
