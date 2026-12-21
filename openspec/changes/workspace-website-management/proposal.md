## Why

The base specification defines the platform's domain (workspaces, websites, analysis), but no product code exists yet: `apps/api` is a bare NestJS scaffold with a single health endpoint, no persistence, no authentication, and no domain modules. Every downstream capability — analysis engine, findings, scoring, reporting — depends on workspaces and websites existing as persisted, tenant-isolated entities. This change delivers the first slice of the domain: user registration with automatic workspace provisioning, and website management, protected by JWT.

## What Changes

- Add PostgreSQL 18 persistence to `apps/api` via Docker Compose (dev) and TypeORM with versioned migrations (`synchronize: false` everywhere)
- Add authentication: `POST /auth/register` (creates the user and auto-provisions their workspace) and `POST /auth/login` (JWT HS256, 7-day access token, Argon2id password hashing)
- Protect all resource endpoints with a JWT guard; workspace data is isolated per tenant via ownership checks
- Add workspace retrieval: `GET /workspaces` returns the authenticated user's workspace
- Add website management: `POST /workspaces/:id/websites`, `GET /workspaces/:id/websites`, `DELETE /websites/:id`
- Add a `Url` value object with validation and normalization (syntactic filtering: rejects localhost and literal IPs, including private ranges; it does not resolve DNS, so the analysis engine must check destination addresses when it makes requests)
- Add NestJS modules `auth`, `workspaces`, and `websites` following Clean Architecture (domain / application / infrastructure / presentation)
- Add a global `ValidationPipe(whitelist)`, the `/api` prefix, and CORS for `localhost:3000`
- Unit tests with in-memory repository implementations covering domain and application layers (≥80% enforced by existing thresholds)

## Capabilities

### New Capabilities

- `authentication`: Email/password registration and login issuing JWT access tokens; every non-auth endpoint requires a valid token.
- `workspace-management`: A workspace automatically provisioned per registered user; retrieval of the authenticated user's workspace with tenant isolation.
- `website-management`: Adding, listing, and deleting monitored websites within a workspace, with strict URL validation and normalization before persistence.

### Modified Capabilities

(none — the base spec's Workspace Management requirement is implemented as specified, not modified)

## Impact

- `apps/api/package.json` — new dependencies: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/passport`, `passport`, `passport-jwt`, `argon2`, `class-validator`, `class-transformer` (+ dev `@types/passport-jwt`)
- `apps/api/src/{domain,application,infrastructure,presentation}/**` — new `auth`, `workspaces`, and `websites` modules
- `apps/api/src/infrastructure/database/**` — DataSource config, TypeORM entities, mappers, and the initial migration
- `docker-compose.yml` (new, repo root) — `postgres:18-alpine` service for dev
- `apps/api/.env.example` — real `DATABASE_URL` and `JWT_SECRET` placeholders
- CI unaffected — `lint`, `build`, and `test` pick up the change automatically; no DB needed in unit tests
