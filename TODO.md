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
- [ ] MongoDB Atlas connection via `MONGODB_URI`
- [ ] User model, register / login / me endpoints, bcrypt, JWT
- [ ] Auth rate limiting, request validation
- [ ] Login and Register pages, AuthContext, ProtectedRoute, real Logout
- [ ] Settings: profile + change password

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
- Project is plain JavaScript (JSX), so there is no TypeScript type-check step; ESLint (incl. `react/prop-types`) plus the production build are the checks.
- Google Fonts (Manrope) loads from the network; falls back to system sans if offline.
