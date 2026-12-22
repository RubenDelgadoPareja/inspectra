**Related Issue:** #16

## Why

Users can register websites, but Inspectra does not analyze them yet. This change delivers the first end-to-end analysis: the user presses a button and learns what is wrong with their site's security and how to fix it. It starts with the security module because it needs no headless browser, so the queue, worker and results can be proven before Playwright is added.

It is the first of three changes towards the reduced first version: engine and security, then SEO, then scoring and the website panel.

## What Changes

- Add Redis and BullMQ, with analyses processed by a worker that runs as a separate process from the API
- Add analyses with a status (`pending`, `running`, `completed`, `failed`), a failure reason and their findings, stored in PostgreSQL
- Add endpoints to start an analysis, read a website and read its latest analysis
- Add a safe HTTP client that refuses to connect to private or reserved addresses, including after redirects
- Add the security module: six HTTP headers, HTTPS enforcement, certificate validity and obsolete TLS versions
- Add a website page in the web app to start an analysis, follow its status and read the findings with their recommendations

## Capabilities

### New Capabilities

- `analysis-engine`: Starting, queueing, running and reading analyses, their life cycle and failures, and the safety rules for outgoing requests.
- `security-analysis`: The security checks on headers and TLS, and the findings they produce.
- `web-website-analysis`: The website page where users start an analysis and read its result.

### Modified Capabilities

(none — existing endpoints keep their contract; `lastAnalysisAt` starts to be filled in)

## Impact

- `docker-compose.yml` — Redis service on `127.0.0.1:6380`, because 6379 is a commonly taken port
- `apps/api` — new dependency `bullmq`; a worker entry point and scripts; a migration adding `analyses` and `findings`; `REDIS_URL` becomes required
- `apps/web` — new route `/dashboard/websites/[id]`; the website list links to it
- CI — no new services; unit tests use local servers and fakes
