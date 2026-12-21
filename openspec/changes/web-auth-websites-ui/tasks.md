## 1. Setup

- [x] 1.1 Replace `NEXT_PUBLIC_API_URL` with server-only `API_URL` in `.env.example` and the web README; fail with a clear message when it is missing
- [x] 1.2 Add a working `lint` script and ESLint config to `apps/web` so `pnpm lint` covers it, and fix what it reports
- [x] 1.3 Add the `server-only` package and the shadcn/ui components needed: input, label, card, alert, alert-dialog
- [x] 1.4 Fix the self-referencing `--font-sans` in `globals.css`, set real app metadata, and remove the scaffold page and its unused assets

## 2. Domain and application

- [x] 2.1 `Workspace` and `Website` types, and typed errors: unauthorized, invalid credentials, email taken, validation, not found, unavailable
- [x] 2.2 Ports: `AuthGateway`, `WorkspaceGateway`, `WebsiteGateway`, `SessionStore`
- [x] 2.3 Use cases with unit tests on in-memory ports: register, log in, log out, load dashboard, add website, delete website (not found counts as success)

## 3. Infrastructure

- [x] 3.1 HTTP client with bearer token, `no-store`, a timeout, and mapping of API responses to typed errors, including array messages and non-JSON bodies
- [x] 3.2 Gateways for auth, workspace and websites
- [x] 3.3 Cookie session store with the attributes from design decision 2 and expiry from `exp`; a malformed token does not start a session
- [x] 3.4 Unit tests for 3.1–3.3

## 4. Session and routing

- [x] 4.1 `requireSession()` and shared handling of 401 for reads and actions
- [x] 4.2 `GET /session/expired` route handler
- [x] 4.3 `src/proxy.ts` with the optimistic redirect for `/dashboard`, and the redirects from `/`
- [x] 4.4 Unit tests for the proxy, the route handler and the 401 path

## 5. Authentication UI

- [x] 5.1 Register and login Server Actions
- [x] 5.2 `/register` and `/login` pages and forms, including the expired-session message and the redirect for signed-in users
- [x] 5.3 Logout action and button in the dashboard header
- [x] 5.4 Component tests: errors, preserved values, pending state, accessible labels

## 6. Dashboard UI

- [x] 6.1 `/dashboard` with workspace name, website list, and empty, loading and error states
- [x] 6.2 Add-website form and action
- [x] 6.3 Delete dialog and action
- [x] 6.4 Component tests: list, empty state, URL rejection, delete confirm, cancel and failure

## 7. Verification

- [x] 7.1 `pnpm lint`, `pnpm build` and `pnpm test` pass at the repo root
- [x] 7.2 In a real browser against the real API: register, add, reject a bad URL, delete, log out, log in
- [x] 7.3 In the browser: tampered cookie leads to `/login` without a loop; API stopped shows the error states; a second user cannot see the first one's websites
- [x] 7.4 Confirm the token is absent from the HTML, component payload, `document.cookie`, browser storage and server logs
- [x] 7.5 Keyboard-only pass and an automated accessibility check on the three pages; check a mobile width
- [ ] 7.6 CI green on the feature branch PR
