# TODO

Legend: [x] done · [ ] pending. Every item is lint-clean, runnable and committed before it is ticked.

## Phase 1 – Project setup and UI architecture
- [x] Monorepo layout (`client/`, `server/`), `.gitignore`, env examples
- [x] Express API skeleton: helmet, CORS allow-list, JSON body limit, 404 + error handlers, `/api/health`
- [x] Vite + React + Tailwind (class-based dark mode, CSS-variable design tokens)
- [x] Theme context (light / dark / system, persisted, no flash on load)
- [x] Responsive layout: navy sidebar, mobile drawer, bottom nav, theme toggle
- [x] Routes and page shells for all sections (placeholders say which phase delivers them)
- [x] UI primitives: Card, Button, PageHeader, EmptyState, Skeleton
- [x] Intl currency/date formatters (INR, integer paise), Axios instance, Toaster
- [x] Lint (ESLint, zero warnings) + production build pass on client and server

## Phase 2 – Authentication and database connection
- [x] MongoDB connection via `MONGODB_URI`; server refuses to boot without `MONGODB_URI` / a 32+ char `JWT_SECRET`
- [x] User model (bcrypt cost 12, unique lowercase email, currency preference)
- [x] `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, plus `PUT /auth/me` and `PUT /auth/password` for Settings
- [x] zod validation (strict: unknown fields rejected), login timing/message does not reveal which emails exist
- [x] Auth rate limiting (20 requests / 15 min per IP), Helmet + CORS allow-list already in place
- [x] Password change invalidates older JWTs and issues a fresh one
- [x] Login and Register pages, AuthContext (persistent session), ProtectedRoute, real Logout
- [x] Settings: profile, currency, theme, change password, log out
- [x] 9 API integration tests (real MongoDB) + 19-step browser end-to-end run, all passing

## Phase 3 – Transaction CRUD
- [ ] Transaction model (integer paise, indexes, user scoping) and API
- [ ] Add / edit / delete with confirmation dialog
- [ ] History page: search, filters, sort, pagination

## Phase 4 – Dashboard and financial summaries
## Phase 5 – Charts and analytics
## Phase 6 – Budget management
## Phase 7 – Responsive polish and UX (error boundaries, skeletons, empty states)
## Phase 8 – Testing, security review, deployment, README screenshots

## Known notes
- JWT is kept in `localStorage` for persistent sessions (simple, but readable by any XSS). A httpOnly-cookie session would be stronger; switching is an architectural change, so it needs your approval.
- The selected currency is saved to the account in Phase 2 but amounts are displayed with it from Phase 3 onwards.
- Project is plain JavaScript (JSX), so there is no TypeScript type-check step; ESLint (incl. `react/prop-types`) plus the production build are the checks.
- Google Fonts (Manrope) loads from the network; falls back to system sans if offline.
