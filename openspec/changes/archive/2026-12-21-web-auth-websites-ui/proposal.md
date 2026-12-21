**Related Issue:** #14

## Why

The API already supports registration, login, workspaces and websites, but `apps/web` still shows the default Next.js page, so nobody can use the product without curl. This change delivers the first usable version of Inspectra: a user can sign up, log in and manage their monitored websites from the browser.

## What Changes

- Add `/register` and `/login` pages; registration logs the user in directly
- Keep the session in an `httpOnly` cookie managed by the Next.js server; the JWT is never exposed to browser JavaScript
- Protect the dashboard, redirect visitors without a session to `/login`, and handle expired sessions
- Add logout
- Add `/dashboard`: list the workspace's websites, add one, and delete one after confirmation, with empty, pending and error states
- Replace the scaffold home page: `/` redirects to `/dashboard` or `/login`
- Replace `NEXT_PUBLIC_API_URL` with a server-only `API_URL` (**BREAKING** for existing `.env.local` files)
- Add linting to `apps/web`, which `pnpm lint` currently skips

## Capabilities

### New Capabilities

- `web-session`: Registration, login, logout, route protection and session expiry in the web app, with the token held in an `httpOnly` cookie.
- `web-website-dashboard`: Viewing, adding and deleting the workspace's websites from the browser.

### Modified Capabilities

(none — the API contract does not change)

## Impact

- `apps/web/src/**` — first code in the `domain`, `application`, `infrastructure` and `presentation` layers, plus new routes and `src/proxy.ts`
- `apps/web/package.json` — `server-only`, ESLint as a dev dependency, and a `lint` script; new shadcn/ui components are generated into `src/components/ui`
- `apps/web/.env.example`, `apps/web/README.md` — `API_URL`
- `apps/api` — no changes
- CI — `pnpm lint` starts covering `apps/web`; no new jobs
