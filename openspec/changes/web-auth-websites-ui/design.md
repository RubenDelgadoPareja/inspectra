## Context

`apps/web` is a Next.js 16.2 scaffold (App Router, React 19, Tailwind v4, shadcn/ui) with a single `Button` component and no product code. The API returns `{ accessToken }` from register and login: an HS256 JWT valid for 7 days, with no refresh or revocation. Domain errors come back as `{ statusCode, error, message }`, where `error` is a stable name such as `EmailAlreadyRegisteredError`; DTO validation errors carry `message` as an array of strings.

Next.js 16 renames `middleware` to `proxy`, and cookies can only be written from Server Actions and Route Handlers, not while rendering Server Components. Both shape the decisions below.

## Goals / Non-Goals

**Goals:**

- Sign up, log in, manage websites and log out entirely from the browser
- Keep the JWT out of reach of client-side JavaScript
- Forms that work with keyboard and screen readers (WCAG 2.1 AA, per the base spec)
- Unit tests for session handling, error mapping and the interactive components

**Non-Goals:**

- API changes, including rate limiting, refresh tokens and token revocation
- Password reset, email verification, profile or workspace settings
- Analyses, scores and the website detail page; the list only shows "Not analyzed yet"
- Editing a website (the API has no endpoint for it)
- React Query, Zustand and SSE; they arrive with the analysis engine
- Automated browser tests

## Decisions

### 1. The Next.js server is the only API client

**Decision:** The browser talks only to Next.js. Server Components read data and Server Actions perform mutations; both call the API with `Authorization: Bearer <token>`, using the server-only variable `API_URL`. Modules that touch the token import `server-only`.

**Rationale:** The token never needs to reach the browser, and no CORS or cookie handling is needed in the API.

**Alternatives considered:** Token in `localStorage` with direct API calls (any XSS could steal a 7-day token that cannot be revoked); the API setting the cookie itself (requires API changes and cross-origin credentials).

### 2. Session cookie holding the API's JWT

**Decision:** Cookie `inspectra_session` contains the JWT as issued, with `httpOnly`, `sameSite=lax`, `path=/`, `secure` in production, and an expiry taken from the token's `exp` claim. Next.js reads `exp` without verifying the signature and never trusts the claims for authorization; the API verifies the token on every request.

**Rationale:** One source of truth for validity, no shared `JWT_SECRET` in the web app, and no session store. `sameSite=lax` plus the Origin check built into Server Actions covers CSRF.

**Alternative considered:** Encrypting the cookie or storing sessions server-side — more moving parts without protecting against anything new, since the cookie is already unreadable from JavaScript.

### 3. Two-level route protection

**Decision:** `src/proxy.ts` redirects to `/login` when a dashboard request has no cookie. The real check happens in the data access layer: every read and action calls `requireSession()`, and a 401 from the API ends the session.

**Rationale:** The proxy is a fast optimistic check. The Next.js docs advise against relying on it alone, because Server Actions can lose proxy coverage after a refactor.

### 4. Expired sessions go through a Route Handler

**Decision:** When the API answers 401 during rendering, redirect to `GET /session/expired`, which deletes the cookie and redirects to `/login?expired=1`. Server Actions delete the cookie directly and redirect to the same page. `/login` and `/register` never redirect based only on the cookie's presence; they first confirm the session with the API.

**Rationale:** A Server Component cannot delete a cookie. Leaving it in place would cause a redirect loop between `/login` and `/dashboard`.

**Trade-off:** Another site could link to this URL and log a user out. The impact is a new login, which is acceptable.

### 5. Server Components and Server Actions, no client data library

**Decision:** The dashboard is a Server Component. Forms use `useActionState` for pending and error states, and successful mutations call `revalidatePath('/dashboard')`. Only forms and the delete dialog are Client Components.

**Rationale:** This slice has one list and two mutations. React Query pays off with live analysis progress, so it is added then.

### 6. The API validates; the web app translates errors

**Decision:** Forms use native HTML constraints (`required`, `type="email"`, `minLength=8`) for fast feedback. URL rules stay only in the API. The API client turns responses into typed errors, and the presentation layer maps them to user-facing copy by status and `error` name. For rejected URLs it shows the API's reason. Network failures and 5xx show a generic retry message; raw error details are only logged on the server, never including tokens or passwords.

**Rationale:** Duplicating the URL rules would let them drift. The website URL field uses `type="text"`, because the API accepts `example.com` without a scheme and `type="url"` would block it.

### 7. Light Clean Architecture

**Decision:**

- `domain/` — `Workspace` and `Website` types, typed errors
- `application/` — ports (`AuthGateway`, `WorkspaceGateway`, `WebsiteGateway`, `SessionStore`) and use cases
- `infrastructure/` — HTTP gateways and the cookie session store
- `presentation/` — forms, website list, dialog, error copy
- `app/` — routes, Server Actions and dependency wiring

**Rationale:** This follows the structure the frontend scaffold spec requires, and the ports let tests run without a server.

### 8. UI copy in English

**Decision:** The interface is in English, with copy kept in the presentation layer and no i18n library.

**Rationale:** The document language and the API's messages are already English. Adding i18n before there is a second language would be speculative.

## Risks / Trade-offs

- **Logout does not revoke the JWT** → the cookie is deleted, but a copied token stays valid for up to 7 days. Accepted until the API supports refresh or revocation; `httpOnly` makes copying it harder.
- **All API traffic now comes from the Next.js server's IP** → future per-IP rate limiting must use a client address forwarded by a trusted proxy, or limit per account. Needed before going public.
- **Personalized pages could be cached** → reading cookies makes the routes dynamic, and API requests use `cache: 'no-store'`.
- **No automated browser tests** → the main flows are checked manually in a browser (task group 7).

## Migration Plan

Developers replace `NEXT_PUBLIC_API_URL` with `API_URL` in `apps/web/.env.local`. There is no data migration, and rollback is reverting the PR.
