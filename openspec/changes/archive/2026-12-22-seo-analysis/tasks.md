## 1. Downloads

- [x] 1.1 Body support in the safe client: limits after decompression, gzip and Brotli, time limit, truncation flag, redirect count
- [x] 1.2 Tests against local servers: oversized body, compression bomb, slow body, corrupt compression, redirects with body

## 2. Domain

- [x] 2.1 Share the finding catalogue helpers between modules
- [x] 2.2 `robots.txt` rules, with tests for groups, longest match, wildcards and hostile patterns
- [x] 2.3 SEO catalogue and rules (design decision 7), with tests for each finding, its limits, and the cases that must not report

## 3. Inspection

- [x] 3.1 Add `htmlparser2` 10; confirm that unit and e2e suites still load
- [x] 3.2 HTML adapter, with tests for SVG titles, malformed HTML, charsets and script-only pages
- [x] 3.3 `robots.txt` and sitemap requests, inconclusive when they fail

## 4. API

- [x] 4.1 Migration, entity and response field for `modules`
- [x] 4.2 Run both modules in the analysis and store them together

## 5. Web

- [x] 5.1 Findings grouped by module, with empty and not-covered states
- [x] 5.2 Component tests

## 6. Verification

- [x] 6.1 Lint, build and all tests pass at the repo root
- [x] 6.2 Migration run and revert with existing analyses
- [x] 6.3 Real analyses of varied sites, comparing the findings with their HTML by hand
- [x] 6.4 Hostile local server: compression bomb and endless body do not stall or exhaust the worker
- [x] 6.5 Browser run of the full flow, with accessibility check and mobile width
- [x] 6.6 CI green on `develop`
