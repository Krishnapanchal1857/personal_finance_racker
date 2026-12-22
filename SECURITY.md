# Security

This document lists the protections in place, how each is verified, and what is **not** covered. It is written for the
people deploying and maintaining the app, so the limitations are as important as the controls.

## Controls

| Area | What is in place | Verified by |
|---|---|---|
| Passwords | bcrypt (cost 12); 8-72 chars with a letter and a number; hashes are never returned by any endpoint | `auth`, `security` tests |
| Sessions | JWT pinned to HS256, 7-day expiry, secret must be 32+ chars; the subject must be a 24-hex id; a password change invalidates every older token | `auth`, `security` tests (alg=none, wrong secret, wrong algorithm, expired, deleted user, object subject) |
| Authorization | Every private route requires a valid token; **every query is scoped to the token's user id**; another user's record returns 404 (existence is not revealed) | `security` authorization sweep over all 16 private endpoints; per-resource isolation tests; browser isolation checks |
| Input validation | Strict zod schemas on body and query: unknown fields rejected (blocks mass assignment and `__proto__`), types enforced (blocks operator objects such as `{"$ne": null}`), real calendar dates, integer paise amounts | `security`, `transactions`, `budgets` tests |
| Injection | No raw query building; user search text is regex-escaped; operator objects in body, query or token subject are rejected | `security` NoSQL tests |
| Brute force | Auth routes 20 requests / 15 min / IP; whole API 600 / 15 min / IP; login gives the same response for unknown email and wrong password and compares against a dummy hash to even out timing | `ratelimit`, `security` tests |
| Transport & headers | Helmet (HSTS, nosniff, frame protection, CSP for the API), `Cache-Control: no-store` on all API responses, `trust proxy` in production | `security` tests |
| CORS | Explicit origin allow-list from `CLIENT_URL` (normalised, https enforced in production); unknown origins get no CORS headers | `security`, `production` tests |
| Browser (XSS) | Strict Content-Security-Policy injected at build: no `unsafe-eval`, scripts only from `self` plus a hash of the one inline theme script, `connect-src` limited to the API origin, `object-src 'none'`. React escapes all rendered data; no `dangerouslySetInnerHTML` | `e2e/csp.py`: zero violations in normal use and injected script / foreign requests are blocked |
| Frontend headers | `vercel.json`: X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP | configuration review |
| Errors | Stack traces and internals never leave the server; 5xx messages are generic in production | `production` tests |
| Configuration | No secrets in the repo or the client bundle; server refuses to boot in production without `MONGODB_URI`, a strong `JWT_SECRET`, and an https `CLIENT_URL` | `production` tests |
| Dependencies | `npm audit`: 0 vulnerabilities (all and production-only) at the time of writing; CI fails on high-severity production findings | CI |
| Demo data | `seed:demo` refuses to run in production unless explicitly overridden | manual check |

## Issues found and fixed during the review

1. **Token subject was passed straight to a query.** A validly signed token with `sub: {"$ne": null}` would have matched the first user. Not exploitable without the signing secret, but fixed as defence in depth: the subject must be a 24-character hex string.
2. **`CLIENT_URL` with a trailing slash silently blocked every browser request.** Origins are now normalised, and production validates them at boot.
3. **A disallowed CORS origin produced a logged 500.** It now simply receives no CORS headers.
4. **No safety net on the general API, no `no-store`, no graceful shutdown.** Added.
5. **Low-contrast text failed WCAG AA** (an accessibility defect with security-UX impact on warnings and errors). Fixed; 0 axe violations.

## Known limitations (deliberate or out of scope)

- **The JWT is stored in `localStorage`.** Any cross-site-scripting bug would let a script read it. The strict CSP, React's output escaping and the absence of HTML injection sinks reduce that risk, but an **httpOnly, SameSite cookie session** (plus CSRF protection) would be stronger. Switching changes the auth architecture, so it was not done without sign-off.
- **No refresh tokens or per-session revocation.** A stolen token is valid until it expires (7 days by default) or the password changes. Lower `JWT_EXPIRES_IN` for stricter needs.
- **No email verification, password reset, 2FA, or account lockout** (only IP rate limiting).
- **Registration reveals whether an email is taken** (409). This is a common usability trade-off; the login endpoint does not reveal it.
- **Rate limits are in memory, per API instance.** With more than one instance, use a shared store (e.g. Redis).
- **MongoDB Atlas allows `0.0.0.0/0`** on free hosting tiers without fixed IPs. Use a unique strong password and a least-privilege database user; move to a fixed-IP or private-network setup if you outgrow this.
- **No audit log** of sensitive actions and no encryption of data fields at rest beyond Atlas's own disk encryption.

## Operating it safely

- Generate `JWT_SECRET` randomly and rotate it if it leaks (this signs everyone out).
- Keep `CLIENT_URL` to the exact origins you serve; never use `*`.
- Run `npm audit` and update dependencies regularly (CI reports high-severity production issues).
- Back up the database (Atlas offers scheduled backups on paid tiers; export manually on the free tier).

## Reporting a vulnerability

Please report privately to the repository owner (e.g. via GitHub Security Advisories) rather than opening a public issue.
