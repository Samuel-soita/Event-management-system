# EventHub

EventHub is an event management platform. People discover events and register for free tickets with a QR code. Organisers publish events, manage attendees and check people in at the door. Administrators manage users and see platform activity.

## Features

**Attendees**
- Browse and search events by keyword, category, city, date range, upcoming/past, with shareable URLs
- One-click registration with capacity, deadline and start-time rules enforced on the server
- Tickets with a QR code and a printable code, an *Add to calendar* (.ics) link, and the join link for online events
- Cancel and re-register while places remain
- Reviews and ratings after an event ends (attendees only)
- In-app notifications and emails: confirmation, time/place changes, cancellations, 24-hour reminders
- Profile, password change (signs out other devices), password reset by email, account deletion

**Organisers**
- Create events as drafts, publish when ready, edit, cancel (attendees notified, with a reason) or delete
- Attendee list with search and filters, CSV export, check-in by ticket code (with undo)

**Administrators**
- Dashboard with platform statistics and the most popular upcoming events
- Manage users: change roles, deactivate/reactivate (ends their sessions immediately)
- Feature events on the home page, manage any event

## Architecture

```
            ┌──────────── web (nginx) ─────────────┐
 browser ──▶│ React SPA  ·  /api/* reverse proxy   │──▶ api (Node.js/Express) ──▶ PostgreSQL
            └──────────────────────────────────────┘          │
                                                              ├──▶ Redis (rate limits, job queue)
                                    worker (BullMQ) ◀─────────┘        │
                                       │  emails, reminders ◀──────────┘
                                       ▼
                                     SMTP (Mailpit in development)
```

| Part | Stack |
| --- | --- |
| `backend/` | Node.js 22, TypeScript, Express 5, Prisma 7 (PostgreSQL), Zod, JWT access tokens + rotating httpOnly refresh cookies, Redis rate limiting, BullMQ worker, Nodemailer, Pino logging |
| `frontend/` | React 19, TypeScript, Material UI 9, TanStack Query, React Router 7, React Hook Form + Zod |
| `e2e/` | Playwright browser tests against the full Docker stack |
| Infrastructure | Docker Compose (PostgreSQL 17, Redis 7, Mailpit, API, worker, nginx), GitHub Actions CI |

The browser only talks to one origin: nginx serves the app and proxies `/api`. The refresh cookie can therefore be `SameSite=Strict` and no CORS is needed in production.

## Quick start (Docker)

Requirements: Docker with Compose v2.

```bash
cp .env.example .env
# Put two long random strings in .env:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

docker compose up -d --build --wait
```

Open http://localhost:8080. Outgoing email is captured by Mailpit at http://localhost:58025.

**Create the first administrator.** There is no seed data and no default account:

```bash
docker compose exec -e ADMIN_EMAIL=you@example.com -e ADMIN_NAME="Your Name" -e ADMIN_PASSWORD='a-strong-passw0rd' \
  api node dist/scripts/create-admin.js
```

Running it again for an existing email promotes that account to admin and resets its password.

Host ports, all bound to `127.0.0.1` and changeable in `.env`: web `8080` (`WEB_HOST_PORT`), PostgreSQL `55432` (`DB_HOST_PORT`), Redis `56379` (`REDIS_HOST_PORT`), Mailpit `58025`/`51025`.

## Local development

```bash
docker compose up -d db redis mailpit          # infrastructure only

cd backend
cp .env.example .env
npm install
npx prisma migrate dev                          # creates tables and generates the client
npm run dev                                     # API on http://localhost:4000
npm run dev:worker                              # in another terminal: emails and reminders

cd ../frontend
npm install
npm run dev                                     # app on http://localhost:5180 (proxies /api to :4000)
```

Create an admin locally with `ADMIN_EMAIL=… ADMIN_NAME=… ADMIN_PASSWORD=… npm run create-admin` in `backend/`.

## Testing

| Suite | Command | What it covers |
| --- | --- | --- |
| Backend integration | `cd backend && npm test` | Every API endpoint against real PostgreSQL and Redis: auth, sessions and token-reuse detection, permissions, validation, concurrency (capacity can't be oversold), notifications, background jobs, CSV/ICS output, CORS and security headers |
| Frontend unit | `cd frontend && npm test` | API client (token refresh, deduplicated refresh, errors), route guards, redirect safety, date helpers |
| End-to-end | `cd e2e && npm ci && npx playwright install chromium && npx playwright test` | Every page and route in a real browser against the Docker stack: deep links, refreshes, back/forward, 404/403, sign-up/sign-in/reset via real email, registration and tickets, organiser workflow incl. check-in and CSV, admin user management, mobile navigation |

Backend tests need the Docker infrastructure running and use their own `eventhub_test` database. Create it once with `docker compose exec db psql -U eventhub -c "CREATE DATABASE eventhub_test"`. The end-to-end suite needs the full stack running. It creates the admin with the command above. Set `AUTH_RATE_LIMIT_SCALE=100` in `.env` for test stacks, because the suite creates many accounts from one IP.

Lint and type checks: `npm run lint` and `npm run typecheck` in `backend/` and `frontend/`. CI runs all of the above on every push and pull request.

## Configuration

Backend environment variables (see `backend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | Connections |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | At least 32 characters each. The server refuses to start without them |
| `ACCESS_TOKEN_TTL_SECONDS`, `REFRESH_TOKEN_TTL_DAYS` | Session lifetimes (defaults 15 min / 30 days) |
| `APP_URL` | Public URL of the web app, used in email links |
| `CORS_ORIGINS` | Comma-separated origins allowed to call the API directly (not needed behind the bundled nginx) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Outgoing email. Leave `SMTP_HOST` empty to run without email |
| `RUN_WORKER_IN_API` | Run the job worker inside the API process (single-instance hosting) |
| `REMINDER_SCAN_MINUTES` | How often to look for events needing a 24-hour reminder (default 5) |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_PASSWORD` | Optional first admin, created on start-up if that email does not exist |
| `COOKIE_SECURE` | Set `true` when served over HTTPS |
| `TRUST_PROXY` | Set `true` behind a reverse proxy so rate limits see real client IPs |
| `AUTH_RATE_LIMIT_SCALE` | Multiplier for sign-in/sign-up/reset limits. Keep `1` in production |

## Deploying to production

1. Put HTTPS in front of the `web` service (a load balancer or a reverse proxy such as Caddy/Traefik) and set `COOKIE_SECURE=true` and `APP_URL=https://your-domain`.
2. Use strong, unique values for `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. Configure a real SMTP provider (`SMTP_*`, `MAIL_FROM`). Mailpit is only for development.
4. `docker compose up -d --build`. Migrations run automatically in the `migrate` service before the API starts.
5. Create the first admin with the command above.
6. Back up the `db-data` volume.

Health check: `GET /api/health` reports database and Redis status (HTTP 503 when degraded).

## Live deployment (free tiers)

The public site runs at https://event-management-system-rosy-delta.vercel.app:

| Part | Host | Config |
| --- | --- | --- |
| Website | Vercel | `vercel.json`. Builds `frontend/` and forwards `/api/*` to the API, so the browser stays on one origin |
| API + job worker | Render, free plan | `render.yaml`. `RUN_WORKER_IN_API=true` runs emails and reminders inside the API |
| PostgreSQL | Neon, free plan | `DATABASE_URL` (use the direct connection string with `sslmode=require`) |
| Redis | Upstash, free plan | `REDIS_URL` (the `rediss://` URL) |

Things to know about the free plans:
- Render sleeps the API after 15 minutes without traffic. The first visit afterwards takes up to a minute while it wakes. The app retries in the background, so pages load once the API is up.
- Reminders are only sent while the API is awake.
- Email is off until `SMTP_HOST` (and `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`) are set in Render. Until then, notifications appear in the app only, and password-reset links are not sent.
- Render's free plan has no shell. Create the first admin by setting `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` and `BOOTSTRAP_ADMIN_PASSWORD` in Render. The account is created on start-up, only if that email does not exist yet. Remove the three settings once you can sign in.
- If Render gives the service a different address than `eventhub-api.onrender.com`, update the `/api` rewrite in `vercel.json`.

## API overview

All endpoints are under `/api` and return JSON. Errors look like `{ "error": { "code", "message", "details?" } }`, and validation errors list problems per field in `details.fields`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password` |
| Me | `GET/PATCH/DELETE /users/me`, `POST /users/me/password` |
| Events | `GET /events` (filters: `q, category, city, from, to, when, featured, sort, page, pageSize`), `GET /events/facets`, `GET /events/mine`, `POST /events`, `GET/PATCH/DELETE /events/:id`, `POST /events/:id/publish`, `POST /events/:id/cancel`, `GET /events/:id/calendar.ics` |
| Registration | `POST/DELETE /events/:id/register`, `GET /registrations/mine`, `GET /registrations/:id` |
| Organiser | `GET /events/:id/attendees`, `GET /events/:id/attendees.csv`, `POST /events/:id/check-in`, `DELETE /events/:id/check-in/:registrationId` |
| Reviews | `GET /events/:id/reviews`, `PUT/DELETE /events/:id/reviews/me` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `DELETE /notifications/:id` |
| Admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id` |

## Security notes

- Passwords are hashed with bcrypt (cost 12). Login timing does not reveal which emails exist, and password reset answers the same way for every email.
- Access tokens are short-lived and kept in memory only. Refresh tokens are random, stored as HMAC hashes, rotated on every use, and kept in an httpOnly `SameSite=Strict` cookie scoped to `/api/auth`. Reuse of an old token revokes the whole session family.
- Role changes and deactivation take effect on the next request. The user is reloaded on every request.
- Self-service sign-up can create attendee or organiser accounts only. Admins are created with the CLI or by another admin.
- Capacity is enforced with a row lock, so concurrent registrations cannot oversell. Check-in is idempotent across scanners.
- Rate limits on sign-in, sign-up and password reset, plus a global API limit (Redis-backed).
- Helmet security headers on the API, and a strict Content-Security-Policy and other headers from nginx. CSV exports are protected against spreadsheet formula injection.

## Payments

All events are free in this version. Paid tickets (M-Pesa or card) can be added later as a separate module once provider credentials are available.
