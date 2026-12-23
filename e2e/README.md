# Browser end-to-end tests

Playwright (Python) scripts that drive the real app in Chromium against a real API and database. They register fresh users
with unique emails, so they can be re-run freely. Each prints `PASS`/`FAIL` lines and a `n/n passed` summary.

| Script | What it verifies |
|---|---|
| `transactions.py` | Add/edit/delete with confirmation, search, type/category/date filters, sort, pagination, user isolation in the UI, mobile layout |
| `dashboard.py` | Summary cards, month-over-month changes, overview, recent list, live updates after add/delete, currency preference |
| `analytics.py` | Pie/bar/area charts render from real data, tooltips, period switcher, empty states, dark mode |
| `budgets.py` | Create/edit/delete budgets, progress/status, warning and exceeded toasts from the real form, month navigation |
| `resilience.py` | Render crash recovery (error boundary), offline handling (single toast, retry), expired session, 404, titles and focus |
| `csp.py` | App runs with zero Content-Security-Policy violations, and the policy blocks injected scripts / foreign requests |
| `a11y_audit.py` | axe-core WCAG 2.0/2.1 A + AA audit of every page, light and dark, desktop and mobile (expects 0 violations) |
| `responsive_sweep.py` | 7 viewport sizes x 7 pages with extreme data: no horizontal overflow |
| `capture_screenshots.py` | Regenerates `docs/screenshots` from the demo account (`npm run seed:demo` first) |

## Running them

```bash
pip install playwright && playwright install chromium

# 1. API on port 5056 (a local MongoDB or Atlas test database)
cd server && PORT=5056 CLIENT_URL=http://localhost:4173 MONGODB_URI=mongodb://127.0.0.1:27017/finance-tracker-e2e \
  JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))") npm start

# 2. Production build of the client served on port 4173 (second terminal)
cd client && VITE_API_URL=http://localhost:5056/api npm run build && npx vite preview --port 4173

# 3. Run a script (third terminal)
python e2e/budgets.py
```

Scripts other than `csp.py` open their browser contexts with `bypass_csp=True`: Playwright's `wait_for_function` evaluates strings inside the page, which the app's strict CSP (correctly) forbids. `csp.py` runs without the bypass and is what proves the app itself works under the policy.

The ports are fixed in the scripts (API `5056`, client `4173`). Auth endpoints are rate limited to 20 attempts per 15 minutes
per IP, so after several scripts in a row restart the API (the counter is in memory) or start it with `AUTH_RATE_LIMIT=1000`.
