# Ledgerly – Personal Finance Tracker

Full-stack personal finance app: React + Tailwind client, Express + MongoDB API, JWT auth.
Built in phases; see [TODO.md](TODO.md) for current status.

## Quick start

```bash
# API
cd server && cp .env.example .env && npm install && npm run dev   # http://localhost:5000/api/health

# Client (new terminal)
cd client && cp .env.example .env && npm install && npm run dev   # http://localhost:5173
```

## Scripts
| Where | Command | Purpose |
|---|---|---|
| client / server | `npm run lint` | ESLint, zero warnings allowed |
| client | `npm test` | Vitest unit tests (formatting, validators, error boundary) |
| client | `npm run build` | Production build |
| server | `npm start` | Run API without watch mode |
| server | `npm test` | API integration tests (needs a MongoDB; see below) |

## Environment variables
| File | Variable | Description |
|---|---|---|
| server/.env | `PORT` | API port (default 5000) |
| server/.env | `CLIENT_URL` | Comma-separated allowed browser origins (CORS) |
| server/.env | `MONGODB_URI` | MongoDB Atlas (or local) connection string. **Required** |
| server/.env | `JWT_SECRET` | 32+ random characters. **Required**. Never commit it |
| server/.env | `JWT_EXPIRES_IN` | Token lifetime, default `7d` |
| server tests | `TEST_MONGODB_URI` | Optional. Defaults to `mongodb://127.0.0.1:27555/finance-tracker-test`; tests drop that database |
| client/.env | `VITE_API_URL` | API base URL including `/api` |

Never commit `.env` files. Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## Structure
```
client/src  components/ pages/ context/ hooks/ services/ utils/ assets/
server      config/ controllers/ middleware/ models/ routes/ services/ utils/
```

## API (so far)
All responses are JSON `{ success, ... }`; errors are `{ success: false, message, errors? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Auth | Body | Notes |
|---|---|---|---|---|
| POST | `/api/auth/register` | – | `name, email, password` | 201 + `token, user`. 409 if email exists |
| POST | `/api/auth/login` | – | `email, password` | 200 + `token, user`. Generic 401 on failure |
| GET | `/api/auth/me` | yes | – | Current user |
| PUT | `/api/auth/me` | yes | any of `name, email, currency` | `currency`: INR, USD, EUR, GBP |
| PUT | `/api/auth/password` | yes | `currentPassword, newPassword` | Returns a new token; older tokens stop working |
| POST | `/api/transactions` | yes | `title, amount, type, category, date, description?` | `amount` is integer **paise**; `date` is `YYYY-MM-DD` |
| GET | `/api/transactions` | yes | query: `type, category, from, to, search, sort (newest/oldest), page, limit (≤100)` | Returns `items` + `pagination` |
| GET | `/api/transactions/:id` | yes | – | 404 if missing or not yours |
| PUT | `/api/transactions/:id` | yes | same as POST (full replace) | 404 if missing or not yours |
| DELETE | `/api/transactions/:id` | yes | – | 404 if missing or not yours |
| GET | `/api/analytics/summary` | yes | query: `month` (YYYY-MM, default current) | Totals, month vs previous month, `% changes` (null = not enough history), `savingsRate`, `topExpenseCategory`. Amounts in paise |
| GET | `/api/analytics/category-expenses` | yes | query: `from, to` (YYYY-MM-DD, inclusive, optional) | `total` and `categories[]` with `amount`, `count`, `percentage`, largest first |
| GET | `/api/analytics/monthly-trends` | yes | query: `months` (1–24, default 6), `month` (end month, default current) | `months[]` oldest first with `income, expense, net`; empty months are zero |
| GET | `/api/analytics/balance-trends` | yes | query: `from, to` (default: last six months to today, max 1100 days) | Daily `points[]` of running `balance`, plus `openingBalance`, `closingBalance`, `hasData` |
| POST | `/api/budgets` | yes | `category` (`Overall` or an expense category), `amount` (paise), `month` (1–12), `year` | 201 + budget with stats. 409 if that category/month already has a budget |
| GET | `/api/budgets` | yes | query: `month`, `year` (both or neither; default current) | `budgets[]` with `spent, remaining, percentage, status` (`ok`/`warning`/`exceeded`) plus `totalSpent` |
| PUT | `/api/budgets/:id` | yes | same as POST (full replace) | 404 if missing or not yours |
| DELETE | `/api/budgets/:id` | yes | – | 404 if missing or not yours |
| GET | `/api/health` | – | – | Liveness check |

`POST`/`PUT /api/transactions` also return `budgetAlerts[]` (budgets at 80%+ for the transaction's month) so the client can show notifications.

Categories — income: Salary, Freelancing, Business, Investments, Gifts, Other Income. Expense: Food, Shopping, Transportation, Rent, Education, Entertainment, Healthcare, Bills, Travel, Other Expenses. A transaction's category must belong to its type.

Password rules: 8–72 characters with at least one letter and one number. Register, login and password routes are rate limited.
