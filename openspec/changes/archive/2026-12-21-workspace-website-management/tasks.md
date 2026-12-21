## 1. Infrastructure: database & config

- [x] 1.1 Create `docker-compose.yml` at the repo root with a `postgres:18-alpine` service (db `inspectra`, credentials for dev, port 5432, named volume)
- [x] 1.2 Install deps in `apps/api`: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/passport`, `passport`, `passport-jwt`, `argon2`, `class-validator`, `class-transformer`, dev `@types/passport-jwt`
- [x] 1.3 Create `src/infrastructure/database/data-source.ts` (CLI-compatible, migrations dir, `synchronize: false`) and register `ConfigModule` + `TypeOrmModule` in `app.module.ts`
- [x] 1.4 Generate the initial migration creating `users`, `workspaces`, `websites` (unique `users.email`, unique `workspaces.slug`, FKs `workspaces.user_id` and `websites.workspace_id` with cascade) and confirm `pnpm dev` connects to Postgres
- [x] 1.5 Update `apps/api/.env.example` with real `DATABASE_URL` and `JWT_SECRET` placeholders matching the compose service

## 2. Domain layer (`src/domain`)

- [x] 2.1 Plain entities: `User` (email, passwordHash), `Workspace` (name, slug, plan, userId), `Website` (url, name, workspaceId, lastAnalysisAt)
- [x] 2.2 `Url` value object implementing the agreed rules (http/https only, default https, lowercase host, no fragment, no trailing slash, keep query, max 2048, reject localhost / literal IPs / private ranges, preserve www) throwing with a machine-readable reason
- [x] 2.3 Slug generation with collision suffix (pure function)
- [x] 2.4 Repository ports: `UserRepository`, `WorkspaceRepository`, `WebsiteRepository`, plus `TransactionRunner` and `PasswordHasher` / `TokenService` ports

## 3. Application layer (`src/application`)

- [x] 3.1 `RegisterUseCase` — validate email/password, reject duplicates (409), hash password, create user + workspace atomically, issue token
- [x] 3.2 `LoginUseCase` — verify credentials, issue 7-day HS256 JWT
- [x] 3.3 `GetWorkspaceUseCase` — return the authenticated user's workspace
- [x] 3.4 `CreateWebsiteUseCase` — normalize via `Url` VO, enforce workspace ownership (404 on foreign id), persist
- [x] 3.5 `ListWebsitesUseCase` — ownership check, return websites with `lastAnalysisAt`
- [x] 3.6 `DeleteWebsiteUseCase` — ownership check, hard delete

## 4. Infrastructure layer (`src/infrastructure`)

- [x] 4.1 TypeORM entities `User`, `Workspace`, `Website` (snake_case tables) with mappers to/from domain entities
- [x] 4.2 TypeORM implementations of the repository ports; `TransactionRunner` via query runner
- [x] 4.3 `Argon2PasswordHasher` and `JwtTokenService` implementations

## 5. Presentation layer (`src/presentation`)

- [x] 5.1 `AuthModule` with `POST /api/auth/register` and `POST /api/auth/login` (DTOs with class-validator)
- [x] 5.2 `JwtAuthGuard` + passport-jwt strategy, with a public decorator for auth and health endpoints
- [x] 5.3 `WorkspacesController` — `GET /api/workspaces`
- [x] 5.4 `WebsitesController` — `POST /api/workspaces/:workspaceId/websites`, `GET /api/workspaces/:workspaceId/websites`, `DELETE /api/websites/:id`
- [x] 5.5 Global `ValidationPipe(whitelist)`, `/api` prefix, CORS allow-list for `localhost:3000`

## 6. Unit tests

- [x] 6.1 `Url` VO tests — every normalization rule and rejection case
- [x] 6.2 Use case tests with in-memory repos — happy paths, duplicate email, bad credentials, foreign-workspace 404s, invalid URL rejection
- [x] 6.3 Slug collision tests
- [x] 6.4 JWT guard/strategy tests with mocks
- [x] 6.5 Confirm `pnpm test:cov` in `apps/api` meets the 80% thresholds on `domain/**` and `application/**`

## 7. Verification

- [x] 7.1 `pnpm lint` and `pnpm build` pass at the repo root
- [x] 7.2 `pnpm test` passes at the repo root
- [x] 7.3 With Docker running: `docker compose up -d`, then run the full flow against `localhost:3001` via curl — register → login → create website → list → delete
- [x] 7.4 Verify tenant isolation: a second registered user cannot read or delete the first user's workspace or websites (404s)
- [x] 7.5 CI green on the feature branch PR
