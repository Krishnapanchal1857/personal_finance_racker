# Ledgerly: Personal Finance Tracker

A full-stack personal finance app: record income and expenses, set monthly budgets, and see your financial health on a
dashboard with interactive charts. React + Tailwind on the front, Express + MongoDB behind a JWT-secured REST API.

**Live demo:** _not deployed yet. After following [Deployment](#deployment), put your Vercel URL here._

| Dashboard | Analytics |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Analytics](docs/screenshots/analytics.png) |
| **Transactions** | **Budgets** |
| ![Transactions](docs/screenshots/transactions.png) | ![Budgets](docs/screenshots/budgets.png) |

<details><summary>Dark mode and mobile</summary>

| Dark | Mobile dashboard | Mobile budgets |
|---|---|---|
| ![Dark](docs/screenshots/dashboard-dark.png) | ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile budgets](docs/screenshots/mobile-budgets.png) |

</details>

## Features

- **Accounts:** register / sign in with JWT, persistent sessions, change password (signs out other devices), profile and currency settings
- **Transactions:** add, edit, delete (with confirmation); default income and expense categories; amounts stored as integer paise
- **History:** search by title, filter by type / category / date range, sort, pagination
- **Dashboard:** balance, income, expenses and savings with month-over-month changes, overview, recent transactions
- **Analytics:** spending by category (donut), six-month income vs expenses (bars), running balance (area), period switcher
- **Budgets:** overall and per-category monthly budgets, live progress, warnings at 80% and when exceeded, toast alerts
- **Experience:** light / dark / system theme, responsive layout (sidebar, drawer, bottom nav), skeleton loaders, empty states,
  error boundaries, toasts, WCAG AA accessibility, installable-ready (manifest + icons)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 3, React Router, Context API, Axios, Recharts, React Hot Toast, Lucide |
| Backend | Node.js 22+, Express 5, Mongoose, JWT (HS256), bcryptjs, zod validation, Helmet, express-rate-limit |
| Database | MongoDB (Atlas in production) |
| Quality | ESLint, Node test runner + supertest, Vitest, Playwright, axe-core, GitHub Actions |
| Hosting | Vercel (client), Render or Railway (API), MongoDB Atlas (database) |

## Project structure

```
client/                 React app
  src/components/       ui/ layout/ auth/ transactions/ dashboard/ budgets/ charts/
  src/pages/            Dashboard, Transactions, Add/Edit, Budgets, Analytics, Settings, Login, Register
  src/context/          AuthContext, ThemeContext
  src/services/         Axios client + API modules   src/hooks/  src/utils/
server/
  config/ models/ controllers/ services/ routes/ middleware/ utils/   (routes -> controllers -> services -> models)
  scripts/seed-demo.js  demo data     tests/  integration + security tests
e2e/                    Playwright browser tests (see e2e/README.md)
docs/screenshots/       README images
render.yaml  server/railway.json  client/vercel.json  .github/workflows/ci.yml
```

Money is stored as **integer paise** (INR) to avoid floating-point errors and formatted with `Intl`. Transaction dates are
calendar days stored at UTC midnight and displayed in UTC, so they never shift with the viewer's timezone.

## Getting started

**Prerequisites:** Node.js 22+, and MongoDB (a local install, Docker `mongo:7`, or a free Atlas cluster).

```bash
git clone <your-repo-url> && cd personal-finance-tracker
npm run install:all

# API
cp server/.env.example server/.env      # then set MONGODB_URI and JWT_SECRET
# Client
cp client/.env.example client/.env      # VITE_API_URL=http://localhost:5000/api

npm run dev:server      # http://localhost:5000/api/health
npm run dev:client      # http://localhost:5173   (second terminal)

# optional: a demo account with six months of data
cd server && npm run seed:demo          # demo@ledgerly.app / Demo12345
```

### Environment variables

| File | Variable | Required | Description |
|---|---|---|---|
| server/.env | `MONGODB_URI` | yes | Connection string incl. database name |
| server/.env | `JWT_SECRET` | yes | 32+ random characters. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| server/.env | `CLIENT_URL` | production | Allowed browser origin(s), comma-separated, e.g. `https://ledgerly.vercel.app`. Defaults to `http://localhost:5173` in development |
| server/.env | `PORT` | no | Default 5000 (hosts set it automatically) |
| server/.env | `JWT_EXPIRES_IN` | no | Default `7d` |
| server/.env | `AUTH_RATE_LIMIT`, `API_RATE_LIMIT` | no | Requests per IP per 15 min. Defaults 20 and 600 |
| client/.env | `VITE_API_URL` | yes | API base URL including `/api`. **Baked in at build time** (also used for the CSP) |

Never commit `.env` files. Secrets are only ever read on the server.

### Scripts

| Command | Purpose |
|---|---|
| `npm run lint` | ESLint on client and server (zero warnings allowed) |
| `npm test` | Server tests (needs MongoDB) + client unit tests |
| `npm run build` | Production client build |
| `npm --prefix server run seed:demo` | Create or reset the demo account (refuses to run in production) |

## API reference

All responses are JSON `{ success, ... }`; errors are `{ success: false, message, errors? }`. Private routes need
`Authorization: Bearer <token>`. Every query is scoped to the authenticated user; other users' records return **404**.

| Method | Path | Body / query | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | `name, email, password` | 201 + `token, user`; 409 if the email exists |
| POST | `/api/auth/login` | `email, password` | Generic 401 on failure |
| GET | `/api/auth/me` | | Current user |
| PUT | `/api/auth/me` | any of `name, email, currency` | `currency`: INR, USD, EUR, GBP |
| PUT | `/api/auth/password` | `currentPassword, newPassword` | Returns a new token; older tokens stop working |
| POST | `/api/transactions` | `title, amount (paise), type, category, date (YYYY-MM-DD), description?` | Also returns `budgetAlerts[]` |
| GET | `/api/transactions` | `type, category, from, to, search, sort (newest/oldest), page, limit (<=100)` | `items` + `pagination` |
| GET / PUT / DELETE | `/api/transactions/:id` | PUT is a full replace | PUT also returns `budgetAlerts[]` |
| POST | `/api/budgets` | `category` (`Overall` or an expense category), `amount (paise)`, `month (1-12)`, `year` | 409 if that category/month exists |
| GET | `/api/budgets` | `month, year` (both or neither; default current) | `spent, remaining, percentage, status` per budget |
| PUT / DELETE | `/api/budgets/:id` | PUT is a full replace | |
| GET | `/api/analytics/summary` | `month` (YYYY-MM) | Totals, this/last month, `% changes` (null = not enough history) |
| GET | `/api/analytics/category-expenses` | `from, to` | Amount, count and percentage per category |
| GET | `/api/analytics/monthly-trends` | `months (1-24, default 6), month` | Zero-filled, oldest first |
| GET | `/api/analytics/balance-trends` | `from, to` (default: last 6 months) | Daily running balance from the true opening balance |
| GET | `/api/health` | | Liveness check |

Categories. **Income:** Salary, Freelancing, Business, Investments, Gifts, Other Income. **Expense:** Food, Shopping,
Transportation, Rent, Education, Entertainment, Healthcare, Bills, Travel, Other Expenses. A transaction's category must
belong to its type. Budget status: `ok` under 80%, `warning` from 80% to 100%, `exceeded` above 100%.

## Testing

| Suite | Count | Run |
|---|---|---|
| Server integration + security tests (real MongoDB) | 103 | `npm --prefix server test` |
| Client unit tests (money parsing, validators, error boundary) | 29 | `npm --prefix client test` |
| Browser end-to-end, accessibility, CSP and responsive checks | 8 scripts | see [e2e/README.md](e2e/README.md) |

Covered: registration/login, JWT validation and forgery, transaction CRUD, filters/pagination, budget calculations and
thresholds, charts, **cross-user data isolation** (API and UI), validation, injection attempts, rate limiting, CORS,
production error behaviour, mobile layouts at 7 viewport sizes, and WCAG 2.1 AA (0 axe violations).
CI (`.github/workflows/ci.yml`) runs lint, tests, build and a dependency audit on every push and pull request.

## Security

Passwords are hashed with bcrypt (cost 12), JWTs are pinned to HS256, all input is validated server-side with strict
schemas, auth routes are rate limited, and responses carry Helmet headers plus `Cache-Control: no-store`. The client ships a
strict Content-Security-Policy. See **[SECURITY.md](SECURITY.md)** for the full list, how it is tested, and known limitations
(notably: the JWT is kept in `localStorage`).

## Deployment

Deploy in this order: **database -> API -> frontend -> connect the two.** About 20 minutes; all three have free tiers.

### 1. MongoDB Atlas

1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. *Database Access* -> add a user with a strong generated password and the **readWrite** role on `finance-tracker`.
3. *Network Access* -> add `0.0.0.0/0`. Free tiers of Render/Railway have no fixed outbound IP, so protection comes from the strong password and least-privilege user.
4. *Connect -> Drivers*: copy the `mongodb+srv://...` string, **add the database name** (`.../finance-tracker?retryWrites=...`), and URL-encode special characters in the password.

### 2. API on Render (or Railway)

**Render:** *New -> Blueprint*, pick this repo (it reads [`render.yaml`](render.yaml)). Fill in the two prompted variables:
`MONGODB_URI` (from step 1) and `CLIENT_URL` (your Vercel URL, see step 3; use the project name you will give Vercel, e.g. `https://ledgerly.vercel.app`).
`JWT_SECRET` is generated for you. Health check: `/api/health`.

**Railway:** *New project -> Deploy from repo*, set **Root Directory** to `server`, add variables `NODE_ENV=production`,
`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, then *Settings -> Networking -> Generate domain*. Config is in [`server/railway.json`](server/railway.json).

The server refuses to start in production without `MONGODB_URI`, a 32+ character `JWT_SECRET`, and an `https://` `CLIENT_URL`
(a bare origin, no path), so misconfiguration fails loudly instead of silently breaking CORS. Free Render instances sleep when idle,
so the first request after a pause can take up to a minute.

### 3. Frontend on Vercel

1. *Add New -> Project*, import the repo, set **Root Directory** to `client` (framework: Vite is auto-detected; [`vercel.json`](client/vercel.json) handles SPA routing and security headers).
2. Add the environment variable **`VITE_API_URL`** = `https://<your-api-host>/api`. It is compiled into the bundle and into the CSP, so set it **before** the first deploy (change it -> redeploy).
3. Deploy. Copy the production URL.

### 4. Connect and verify

1. Make sure the API's `CLIENT_URL` equals the Vercel URL exactly (scheme + host, no trailing path). Several origins can be comma-separated (e.g. a custom domain). Redeploy the API if you changed it.
2. Check: `curl https://<api-host>/api/health` returns `{"success":true,...}`.
3. Open the Vercel URL, register, add a transaction, open Analytics, and reload a deep link such as `/budgets` (should not 404).
4. Optional: `curl -I https://<api-host>/api/health` shows `strict-transport-security`, `content-security-policy` and `cache-control: no-store`.
5. Put the URL at the top of this README.

Vercel *preview* deployments have different URLs and are not in `CLIENT_URL`, so they cannot call the API unless you add them.

### Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Browser console: "blocked by CORS policy" | `CLIENT_URL` on the API does not match the page's origin exactly. Fix and redeploy the API |
| "Network error" toast on every page | `VITE_API_URL` is wrong or missing (it is read at build time: fix it and redeploy the client) |
| Refused by CSP in the console | The API host differs from the `VITE_API_URL` used for the build. Rebuild with the right value |
| API exits at start with `CLIENT_URL is required` / `must use https` | Set `CLIENT_URL` to your `https://` frontend origin |
| `MongooseServerSelectionError` | Wrong `MONGODB_URI`, password not URL-encoded, or Atlas Network Access blocks the host |
| 404 when reloading `/budgets` | Root Directory is not `client`, so `vercel.json` is not applied |
| 429 "Too many attempts" | Auth rate limit (20 per 15 min per IP). Wait, or raise `AUTH_RATE_LIMIT` |
| First request very slow | Free API tier waking from sleep |

## Known limitations and ideas

No email verification or password reset, no refresh tokens or server-side session revocation (a password change revokes all
tokens), no offline mode (manifest and icons exist, but no service worker), and rate limiting is per API instance (use a shared
store such as Redis if you run several). Natural next steps from the original brief: CSV / PDF export, recurring transactions,
monthly email reports.
