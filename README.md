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
| client | `npm run build` | Production build |
| server | `npm start` | Run API without watch mode |

## Environment variables
| File | Variable | Description |
|---|---|---|
| server/.env | `PORT` | API port (default 5000) |
| server/.env | `CLIENT_URL` | Comma-separated allowed browser origins (CORS) |
| client/.env | `VITE_API_URL` | API base URL including `/api` |

Auth and database variables (`MONGODB_URI`, `JWT_SECRET`) arrive in Phase 2. Never commit `.env` files.

## Structure
```
client/src  components/ pages/ context/ hooks/ services/ utils/ assets/
server      config/ controllers/ middleware/ models/ routes/ services/ utils/
```
