## Context

The API (NestJS 11, TypeORM, PostgreSQL 18) manages users, workspaces and websites. Website URLs are filtered by syntax only: a hostname can still resolve to a private address, and the previous design assigned that check to this engine. This is the first time the server connects to addresses chosen by users.

The base spec asks for BullMQ on Redis, statuses `pending | running | completed | failed`, and findings with severity, impact, recommendation and reference.

Checked with Node 24 before writing this design:

- Node can negotiate TLS 1.0 and 1.1 with `@SECLEVEL=0`, so obsolete versions can be detected. It cannot offer SSLv3.
- A custom `lookup` pins the connection to an address that was already checked, but it is not called when the host is a literal IP.

## Goals / Non-Goals

**Goals:**

- A complete path from button to findings
- No outgoing connection to private, reserved or loopback addresses
- No analysis stuck in `pending` or `running`
- A module contract that SEO and performance can reuse

**Non-Goals:**

- Scores, global score and finding history (third change)
- SEO, performance and Playwright; mixed content also waits for the browser, because it needs the rendered page
- SSE; the page polls while an analysis is active
- Scheduled analyses, cancellation and retries by the user other than starting a new one
- Certificate chain grading, cipher grading and SSLv3 detection

## Decisions

### 1. The worker is a separate process of the same package

**Decision:** `apps/api` gets a second entry point that boots a Nest application context without HTTP. It shares domain, application and database code with the API. In development, one entry point starts both in the same process, so `pnpm dev` needs a single TypeScript watcher. BullMQ is used directly behind a port, without a Nest wrapper.

**Rationale:** The API stays responsive while analyses run, and workers can be scaled on their own. This matters more once Playwright arrives.

**Alternatives considered:** Processing inside the API process (simpler, but slow analyses compete with requests); a new `apps/worker` package (needs the shared code extracted first, without a benefit today).

### 2. PostgreSQL is the source of truth, Redis only carries work

**Decision:** Starting an analysis inserts a `pending` row and then adds a job whose id is the analysis id and whose payload is only that id. If queueing fails, the analysis is marked `failed` and the API answers `503`.

**Rationale:** Statuses survive losing Redis, and there is no second place to read them from.

**Alternative considered:** Reading status from BullMQ — ties the API contract to the queue and loses history.

### 3. One active analysis per website, enforced by the database

**Decision:** A partial unique index on `analyses(website_id) WHERE status IN ('pending','running')`. A second request answers `409`.

**Rationale:** It prevents double clicks and races from flooding a target site, without a check that could be raced.

### 4. Every analysis ends

**Decision:** Each analysis has a 30-second limit, matching the base spec. Jobs run once, without automatic retries. When the worker starts, and every minute, it marks as `failed` any analysis that has been active for more than 5 minutes.

**Rationale:** Without this, a crashed worker would leave a website blocked forever by the index in decision 3. Automatic retries would hide failures and hit the target again.

**Trade-off:** During a long backlog, a waiting analysis can expire. Acceptable at this scale, and the user can start it again. A worker must skip jobs whose analysis is no longer `pending`.

### 5. Safe HTTP client for every connection to a target

**Decision:** One infrastructure component opens all connections to analyzed sites, both HTTP and raw TLS:

- Resolve the hostname and refuse it if **any** resulting address is not public: loopback, private, link-local (including cloud metadata), carrier-grade NAT, multicast, reserved, and IPv6 forms that embed an IPv4 address
- Connect only to the checked address, through a pinned `lookup`, so a second DNS answer cannot change the target
- Check literal IPs explicitly, since they skip `lookup`
- Follow at most 5 redirects by hand, applying the same checks to each hop
- Allow only `http` and `https` on ports 80 and 443
- Read headers only, discard the body, cap the header size, and time out each connection after 10 seconds
- Send a fixed `User-Agent` (`InspectraBot/1.0`) and never forward credentials or cookies

**Rationale:** Checking and then connecting by name leaves a DNS rebinding gap. Keeping all rules in one place means later modules cannot forget them.

**Alternatives considered:** Checking only when a website is added (DNS can change later); network egress rules (a good second layer in production, but they do not protect development and depend on the hosting).

### 6. Invalid certificates are findings, not failures

**Decision:** The client connects without rejecting invalid certificates and records the validation error. The analysis fails only when no response can be obtained.

**Rationale:** An expired certificate is exactly what the user needs to hear about. Nothing secret is sent, so accepting the certificate to read public headers is safe here. This option stays inside this component.

### 7. Findings come from a catalogue

**Decision:** Each module is a function from observations to findings `{ key, evidence }`. A catalogue in the domain holds module, severity, title, description, impact, recommendation and reference per key. The full text is stored with each finding, in English like the rest of the interface.

**Rationale:** Rules can be tested without a network, texts live in one place, and past analyses do not change when the wording does.

### 8. Rules for deciding that a header is missing

**Decision:** Headers are evaluated on the final response after redirects. HSTS counts only over HTTPS and with `max-age` above 0. A report-only CSP does not count as a CSP. A CSP with `frame-ancestors` satisfies the `X-Frame-Options` check. `X-Content-Type-Options` must be `nosniff`.

**Rationale:** Checking only for presence would report protection that does not exist, or ask for a header that is already superseded. Severities follow the base spec's table.

### 9. Polling in the web app

**Decision:** The website page is a Server Component that passes the latest analysis to a Client Component. While the analysis is active, that component asks a Next.js Route Handler for it every 2 seconds, pauses when the tab is hidden, and stops when the analysis ends.

**Rationale:** Analyses last seconds, and this keeps the token on the server with no new client library. SSE replaces it in a later change.

**Alternative considered:** `router.refresh()`. It was implemented first, but in Next.js 16.2 the refreshed page arrived without always being rendered, which left finished analyses showing as active.

## Risks / Trade-offs

- **The server connects to addresses chosen by users** → decision 5, with tests for each blocked range, redirects and rebinding. Production should add egress rules as a second layer.
- **Inspectra could be used to send traffic to third parties** → one active analysis per website, a handful of requests per analysis and limited worker concurrency (5). Limits per account are needed before going public.
- **Sites may block bots or answer differently to them** → findings show the final URL and status code, so the user can tell. A blocked response is still evaluated.
- **TLS 1.0/1.1 probes can be inconclusive** (a timeout or reset) → report a finding only when the old handshake succeeds; never guess.
- **Sites on other ports cannot be analyzed** → they can still be added, and the analysis fails with a clear reason.

## Migration Plan

Run `docker compose up -d --wait` to start Redis, change `REDIS_URL` to port 6380 in `apps/api/.env`, and run `migration:run`. The migration only adds tables, and its `down` drops them. Production needs Redis with `maxmemory-policy noeviction`, as BullMQ requires.
