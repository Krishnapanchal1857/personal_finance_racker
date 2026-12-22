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
- [x] Transaction model (integer paise, user-scoped indexes) and `/api/transactions` CRUD
- [x] Server validation: type/category must match, real calendar dates, no unknown fields, `userId` only from the token
- [x] Every query scoped to the signed-in user; other users get 404 on read, update and delete
- [x] List API: filter by type, category, date range; title search (regex-escaped); sort; pagination
- [x] Add / edit form with inline validation, type switch resets category, 2-decimal rupee parsing without floats
- [x] History page: search, filters, sort, pagination, skeleton, error + empty states, responsive rows
- [x] Delete with accessible confirmation dialog (focus, Escape); success toasts
- [x] 11 transaction API tests (20 total) + 29-step browser end-to-end run, all passing

## Phase 4 – Dashboard and financial summaries
- [x] `GET /api/analytics/summary`: totals, this/last month, month-over-month % (null when no history), savings rate, top expense category; one user-scoped aggregation
- [x] Four summary cards (Total balance, income, expenses, Savings = income − expenses) with change badges
- [x] Financial overview: monthly income/expenses/net, income-vs-expenses comparison, spending trend text
- [x] Recent transactions (latest 5) with delete + confirmation and "View all"
- [x] Figures refresh after add/delete; skeleton, error + retry and empty states; mobile and dark mode checked
- [x] 6 more API tests (26 total), 18-step dashboard browser run; earlier suites re-run, all passing

## Phase 5 – Charts and analytics
- [x] `GET /api/analytics/category-expenses`, `/monthly-trends`, `/balance-trends` (user-scoped, validated, zero-filled)
- [x] Donut chart: spending by category, slice %, category colours, tooltip, legend with amounts, period switcher (this month / last month / last 3 months / all time)
- [x] Bar chart: income vs expenses for the last six months; accessible data table
- [x] Area/line chart: running balance (daily) that starts from the true opening balance
- [x] Loading, error + retry and empty states per chart; dark mode and mobile checked
- [x] 14 more API tests (40 total), 25-step chart browser run; earlier suites re-run, all passing

## Phase 6 – Budget management
- [x] Budget model (unique per user + category + month + year, integer paise); `Overall` plus the ten expense categories
- [x] `POST/GET/PUT/DELETE /api/budgets`: validation, 409 on duplicates, 404 for other users' budgets
- [x] Spent / remaining / usage % / status derived from transactions on every read, so add, edit and delete are always reflected
- [x] Status: on track < 80%, approaching limit 80–100%, over budget > 100%
- [x] `budgetAlerts` returned on transaction create/update; "approaching" and "budget exceeded" toasts in the UI
- [x] Budgets page: month navigator, overall + category cards with progress bars, create/edit dialog, delete confirmation, over-limit banner, empty/error/loading states
- [x] 11 more API tests (51 total), 28-step browser run; earlier suites re-run, all passing

## Phase 7 – Responsive polish and UX
- [x] Accessibility: axe-core audit of every page (light/dark, desktop/mobile) went from 30+ contrast failures to 0 violations; AA-safe colour tokens, skip link, focus moved to content on navigation, per-page titles, inert closed drawer, heading order, landmarks
- [x] Error boundaries (app-wide and per route, auto-reset on navigation) with a friendly fallback
- [x] One deduplicated network-error toast, "session expired" notice and redirect, `notifyError` helper
- [x] Responsive sweep: 7 viewport sizes x 7 pages (49 combinations) with extreme data; fixed overflow on Budgets/Analytics at 360px, card-style rows up to xl, 4-up filters on tablets
- [x] PWA basics: web manifest, 192/512 and maskable icons, apple-touch-icon (no service worker, so not available offline)
- [x] Client unit tests (Vitest): money parsing/formatting, validators, ErrorBoundary (29 tests)
- [x] Browser runs: error handling 17 steps (offline, expired session, render crash); all earlier suites re-run and passing

## Phase 8 – Testing, security review and deployment
- [x] Security review with fixes: token subject validation, CORS origin normalisation and clean refusal, production boot checks, global API limiter, `no-store`, graceful shutdown (see SECURITY.md)
- [x] 52 new server tests: authorization sweep, token forgery, NoSQL injection, mass assignment, prototype pollution, CORS, rate limits, production error behaviour (103 server tests)
- [x] Strict build-time CSP verified in a browser; `vercel.json` with SPA rewrite and security headers; Analytics code-split (main bundle ~900 kB -> 409 kB)
- [x] GitHub Actions CI (lint, tests with a MongoDB service, build, dependency audit), reproduced locally on a clean `git archive` checkout
- [x] Deployment config: `render.yaml`, `server/railway.json`, `client/vercel.json`; step-by-step guide and troubleshooting in README
- [x] Demo seed script, README screenshots, `e2e/` Playwright suites in the repo, SECURITY.md
- [ ] **Needs you:** create the Atlas/Render/Vercel accounts and deploy (I cannot do this from here), then add the live URL to the README

## Known notes
- Primary buttons use navy text on emerald: white on #10B981 is only 2.5:1 contrast (fails WCAG AA). Text colours for income/expense/links use darker `-fg` tokens; chart colours keep the brand palette.
- The app is installable-ready (manifest + icons) but has no service worker, so there is no offline mode.
- Auth endpoints are rate limited to 20 requests / 15 min per IP, which automated browser test runs can hit; restart the dev API to reset the in-memory counter.
- Balance and Savings use the same formula (income − expenses), as specified, so their all-time values are equal. The cards differ in context: balance compares with end of last month, savings shows savings rate and this month vs last.
- "Spending trend" on the dashboard is a month-over-month comparison; the interactive trend charts live on the Analytics page.
- The pie chart has its draw-in animation disabled: Recharts skipped the slice labels when the data changed while animating.
- JWT is kept in `localStorage` for persistent sessions (simple, but readable by any XSS). A httpOnly-cookie session would be stronger; switching is an architectural change, so it needs your approval.
- Amounts are displayed in the currency chosen in Settings, but changing currency only changes the symbol/format, it does not convert stored values.
- Transaction dates are calendar days stored at UTC midnight and shown in UTC, so they never shift with the viewer's timezone.
- Project is plain JavaScript (JSX), so there is no TypeScript type-check step; ESLint (incl. `react/prop-types`) plus the production build are the checks.
- Google Fonts (Manrope) loads from the network; falls back to system sans if offline.
