# SliqDesk admin panel

React, TypeScript and Vite frontend for the existing SliqDesk backend. Needs Node 22.

## Run
    npm install
    cp .env.example .env
    npm run dev          # http://localhost:5173

The backend must be running on port 5000 (change `vite.config.ts` if not).

## Check
    npm run typecheck
    npm run lint
    npm test
    npm run format

## Docker (frontend only)
    docker compose up --build     # http://localhost:8080

Set `BACKEND_URL` (no trailing slash) if the backend isn't on the host at port 5000.
With `NODE_ENV=production` the backend marks the refresh cookie Secure, so use HTTPS outside localhost.

## Design notes
- Access token is kept in memory; the refresh token stays in the backend's HttpOnly cookie.
- Refresh calls are serialised because the backend rotates tokens.
- Role checks in the UI control visibility only. The backend enforces access.
- Organization data is cached per user and cleared on logout.

## Known backend gaps
- No dashboard stats endpoint (overdue, unassigned, trend).
- Ticket list lacks SLA fields.
- No organization name in `/auth/me`; no user reactivation endpoint.
