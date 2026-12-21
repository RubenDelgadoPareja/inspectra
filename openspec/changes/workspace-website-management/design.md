## Context

`apps/api` is a NestJS 11 scaffold with only a health controller, no database, no auth, and empty Clean Architecture layers (`src/domain`, `src/application`, `src/infrastructure`, `src/presentation`). Jest is configured inline in `apps/api/package.json` with 80% line/function coverage thresholds on `src/domain/**` and `src/application/**`. The base spec mandates PostgreSQL + TypeORM, Passport (JWT + session), and per-tenant data isolation. Session auth, Redis/BullMQ, and the analysis engine are explicitly out of scope for this change.

Decisions below come from the design review of 2026-12-09 with the project owner.

## Goals / Non-Goals

**Goals:**

- Registration provisions exactly one workspace per user, per the base spec scenario ("registers and completes onboarding → creates a workspace")
- Websites are persisted with validated, normalized URLs
- All resource endpoints are authenticated and workspace-scoped with ownership checks
- Domain and application layers are fully unit-tested with in-memory repository implementations
- Schema is reproducible via TypeORM migrations from day one

**Non-Goals:**

- Any UI work (separate change)
- Refresh tokens and session auth (deferred to the reporting / shared-report phase)
- Multiple workspaces per user; workspace update/delete endpoints
- Redis and BullMQ (arrive with the analysis engine)
- E2E/integration tests against a real database (arrive with the analysis engine)
- Latest score in website listings — no analyses exist yet, so scores and `lastAnalysisAt` are null

## Decisions

### 1. Identity model: one user → one workspace, auto-provisioned

**Decision:** `POST /auth/register` accepts `{email, password, workspaceName?}` and creates a User and their Workspace atomically (single transaction). The workspace gets `plan: "free"` and a slug derived from the workspace name (defaulting to the email local part) with a collision suffix.

**Rationale:** The base spec ties workspace creation to registration/onboarding, and no requirement asks for multiple workspaces per user. The owner is expressed as `workspaces.user_id`.

**Alternative considered:** N workspaces per user created via `POST /workspaces` — deferred; relaxing a 1:1 into 1:N later is a small migration.

### 2. Argon2id hashing + single 7-day HS256 access token

**Decision:** Passwords are hashed with Argon2id via the `argon2` package. Login issues a JWT (`{sub: userId, email}`, HS256, 7-day expiry) signed with `JWT_SECRET` from env. No refresh tokens yet.

**Rationale:** Argon2id is the OWASP-recommended hash. A single long-lived access token keeps this change small; there is no client yet that would benefit from refresh rotation.

**Alternatives considered:** bcrypt (more examples online, weaker recommendation); access+refresh pair (more scope, no consumer yet).

### 3. TypeORM with versioned migrations, `synchronize: false`

**Decision:** A CLI-compatible DataSource config plus a migrations directory; one initial migration creating `users`, `workspaces`, and `websites`. `synchronize` stays off in every environment.

**Rationale:** Reproducible schema, no drift between dev machines and future CI databases, and no prod hazard from auto-DDL.

**Alternative considered:** `synchronize: true` in dev — fast but masks drift; rejected.

### 4. `Url` value object with syntactic target filtering

**Decision:** Accept only `http`/`https` (assume `https` when the scheme is missing); lowercase scheme and host; strip fragments and trailing slashes; keep query strings; max 2048 chars; reject `localhost`, and literal IPs (which covers private/reserved ranges); preserve `www.` as typed.

**Rationale:** These URLs will eventually be fed to a headless browser. Rejecting obvious internal targets at the domain boundary is a first filter, not full SSRF protection: hostnames are not resolved here, because DNS can change between storage and fetch. The analysis engine must validate the resolved address at request time. Normalizing before persistence gives monitored URLs a stable identity.

**Alternative considered:** Accept any parseable URL (rejected: security); stripping `www.` (rejected: changes the user-visible identity of the site).

### 5. Hard delete of websites with cascade

**Decision:** `DELETE /websites/:id` removes the row; analyses and findings cascade when they exist in the future.

**Rationale:** No analysis data exists yet, and when it does, deleting a website should remove its history (tenant data hygiene). Soft delete introduces hidden state with no requirement behind it.

**Alternative considered:** Soft delete — revisit if an audit/restore requirement ever appears.

### 6. Unit tests with in-memory repositories

**Decision:** Domain entities/VOs and use cases are tested against in-memory implementations of the repository ports. The JWT guard is tested with a mocked strategy.

**Rationale:** Clean Architecture makes the ports cheap to fake; the existing 80% thresholds then cover all business logic. E2E with testcontainers arrives with the analysis engine, where orchestration actually needs a database.

**Alternative considered:** supertest e2e now — requires a DB in CI, premature.

### 7. Fixed API surface; ownership failures return 404

**Decision:** Exactly: `POST /auth/register`, `POST /auth/login`, `GET /workspaces`, `POST /workspaces/:id/websites`, `GET /workspaces/:id/websites`, `DELETE /websites/:id`. Global prefix `/api`, CORS allow-list for `localhost:3000`. Requests touching a workspace or website not owned by the authenticated user return `404 Not Found`.

**Rationale:** The set covers the base spec scenarios with nothing speculative. Nested routes keep `workspaceId` explicit (future-proof for 1:N) and force per-request ownership checks. 404 over 403 avoids leaking the existence of other tenants' resources.

### 8. Persistence mapping isolated from the domain

**Decision:** Domain entities are plain classes with zero decorators. TypeORM entities live in `src/infrastructure/database/entities` with mappers to/from the domain. Registration runs user+workspace creation through a `TransactionRunner` port, implemented with a TypeORM query runner.

**Rationale:** The base spec mandates zero external dependencies in the domain layer; decorators would couple it to TypeORM.

**Alternative considered:** Decorating domain entities directly — rejected: violates the layering rule.

## Risks / Trade-offs

- **`argon2` native binding** may fail to build on exotic Node versions → mitigation: prebuilt binaries exist for Node 24; `bcryptjs` is a drop-in fallback if the build ever breaks (must be chosen before the first real user, not after).
- **Docker daemon must be running** for local dev → documented in `.env.example` and README; CI is unaffected since unit tests need no database.
- **7-day non-refreshing token** is a deliberate security trade-off acceptable pre-UI → revisit with refresh tokens when the web client ships.
- **1:1 user↔workspace encoded now** → moving to 1:N later requires a small migration, accepted to keep this slice minimal.
