## 1. Infrastructure

- [x] 1.1 Redis service in `docker-compose.yml` (loopback, port 6380, `noeviction`, healthcheck) and `REDIS_URL` in `.env.example` and the README
- [x] 1.2 Add `bullmq`; confirm that unit and e2e suites still load
- [x] 1.3 Migration and TypeORM entities for `analyses` and `findings`, with cascades, the partial unique index and an index for the latest analysis

## 2. Domain

- [x] 2.1 `Analysis` with its allowed status transitions, failure reasons, and `Finding`
- [x] 2.2 Public address policy for IPv4 and IPv6, including embedded IPv4 forms, with tests for each range and its edges
- [x] 2.3 Security finding catalogue and rules (design decision 8), with tests for each header, HTTPS, certificate and TLS versions

## 3. Safe HTTP client

- [x] 3.1 Resolve, check and pin addresses; literal IP and port checks; manual redirects; time and size limits
- [x] 3.2 TLS inspection: certificate validation error and TLS 1.0/1.1 probes
- [x] 3.3 Tests against local servers with an injected resolver and policy: private targets, redirects to internal hosts and literal IPs, rebinding, redirect loops, slow and oversized responses, invalid certificates, obsolete TLS

## 4. Application and API

- [x] 4.1 Repositories and queue port, with in-memory versions for tests
- [x] 4.2 Use cases: start analysis, get website, get latest analysis, run analysis, expire stale analyses
- [x] 4.3 Endpoints and error mapping (`202`, `404`, `409`, `503`)

## 5. Worker

- [x] 5.1 Worker entry point, processor with concurrency 5, 30-second limit and clean shutdown
- [x] 5.2 Periodic expiry of stale analyses
- [x] 5.3 `pnpm dev` starts API, worker and web; production start script for the worker

## 6. Web

- [x] 6.1 Gateway, use cases and types for websites and analyses
- [x] 6.2 `/dashboard/websites/[id]` with never analyzed, active, failed, completed and not-found states; links from the list
- [x] 6.3 Start action and polling while active
- [x] 6.4 Findings list with severity counts and details
- [x] 6.5 Component and action tests

## 7. Verification

- [x] 7.1 Lint, build and all tests pass at the repo root
- [x] 7.2 Real analyses of public test sites: a well-configured one, one with missing headers, an expired certificate and an unreachable host
- [x] 7.3 A public hostname that resolves to `127.0.0.1` is refused without any connection reaching a local listener
- [x] 7.4 Simultaneous starts give one `202` and the rest `409`; Redis stopped gives `503`; a worker killed mid-analysis does not block the website
- [x] 7.5 Tenant isolation for the new endpoints
- [x] 7.6 Browser run of the full flow, with accessibility check and mobile width
- [ ] 7.7 CI green on the feature branch PR
