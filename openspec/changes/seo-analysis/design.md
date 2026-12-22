## Context

The engine from `analysis-engine-security` runs one module. Its safe client reads headers and drops the body. Findings already store their module.

The base spec evaluates SEO on the rendered DOM, which needs Playwright. The reduced first version leaves the browser out, so this change reads the HTML as the server sends it.

Checked before writing this design, on the home pages of seven well-known sites:

- Pages weigh up to 912 KB uncompressed, and one closes its `<head>` after 828 KB. A small limit would miss real metadata.
- One page has 11 `<title>` elements. Those inside SVG icons are not page titles, so matching text with regular expressions would give wrong results.
- `htmlparser2` 12 is published only as an ES module, like the packages that broke the API's Jest suites before. Version 10 also ships CommonJS.

## Goals / Non-Goals

**Goals:**

- Findings a consultant would agree with: when a check is inconclusive, report nothing
- Downloads that a hostile site cannot use to exhaust the worker
- Rules testable without a network

**Non-Goals:**

- Scores (next change)
- Rendering JavaScript
- Crawling more than one page. Title uniqueness needs this, so it waits
- Hreflang: from one page there is no way to know whether a site should have it
- URL structure: users register home pages, where length and parameters say little
- Validating structured data or every URL in the sitemap

## Decisions

### 1. Analyze the HTML sent by the server

**Decision:** Parse the response of the main request. When the body has under 100 characters of visible text and at least one script, report that the content depends on JavaScript, and skip the checks on headings and images.

**Rationale:** Search engines read this HTML first, and several other crawlers never run scripts. Without the special case, a client-rendered site would get a list of false "missing" findings instead of its real problem.

**Alternative considered:** Adding Playwright now. It is accurate for every site, but brings a browser per analysis, memory limits and a new way to reach internal addresses that the safe client does not cover.

### 2. Limited downloads

**Decision:** The safe client can return a body, up to a limit counted after decompression: 2 MB for the page, 500 KB for `robots.txt` (the minimum that RFC 9309 asks crawlers to support) and 64 KB for the sitemap, enough to see its root element. It accepts gzip and Brotli and stops reading at the limit. The connection timeout covers the body too.

**Rationale:** Counting decompressed bytes stops compression bombs.

**Consequence:** If the page was cut short, elements that were not seen are never reported as missing.

### 3. `htmlparser2` 10 as a streaming parser

**Decision:** An infrastructure adapter turns the HTML into plain observations (title, metas, headings, images, links). The domain only sees those. Elements inside `<svg>`, `<template>` and `<noscript>` are ignored. Parsing stops at 512 nested elements, as browsers do: the parser's time grows with the square of the depth, and a 2 MB page of unclosed tags blocked it for more than 12 seconds. The text is decoded with the charset of the `Content-Type` header, then the one in `<meta>`, then UTF-8.

**Alternatives considered:** `parse5` and `cheerio` build the whole tree, which these checks do not need.

### 4. A small `robots.txt` matcher of our own

**Decision:** Implement the RFC 9309 rules needed for one question: may Googlebot fetch this page? That is group selection (`Googlebot`, then `*`), longest match, `Allow` winning ties, and the `*` and `$` wildcards. Wildcards are matched without regular expressions.

**Rationale:** The file is written by the analyzed site. Turning its patterns into regular expressions would let it stall the worker.

### 5. Secondary requests never fail the analysis

**Decision:** `robots.txt` and the sitemap are requested from the final origin, alongside the TLS probes. The sitemap is the first one declared in `robots.txt`, or `/sitemap.xml`. A timeout or a blocked address counts as inconclusive and gives no finding.

### 6. Pages that cannot be evaluated

**Decision:** If the final status is not 2xx, there is one SEO finding with the status and no other SEO finding. The same applies if the page is not HTML. Security findings are not affected.

A 401, 403 or 429 is reported as "the site did not let Inspectra read the page", a warning.

**Rationale:** Listing the missing metadata of an error page hides the actual problem. Large sites often deny access to unknown bots only, so calling it a critical error would usually be false.

### 7. Severities and ranges

| Finding | Severity |
| --- | --- |
| Error status | critical |
| `noindex` (meta or `X-Robots-Tag`) | critical |
| Page blocked by `robots.txt` | critical |
| Missing or empty title | critical |
| Access denied (401, 403 or 429) | warning |
| Not HTML | warning |
| Content depends on JavaScript | warning |
| `nofollow` for the whole page | warning |
| `robots.txt` answers with a server error | warning |
| Canonical points to another page, or several that differ | warning |
| Missing description | warning |
| No H1 or an empty one | warning |
| Images without `alt` | warning |
| Two or more redirects in a row | warning |
| Missing canonical | info |
| Title outside 30–60 characters | info |
| Description outside 70–160 characters | info |
| More than one H1 | info |
| Skipped heading levels | info |
| No `robots.txt` | info |
| No sitemap, or not valid | info |
| Missing `og:title`, `og:description` or `og:image` | info |
| No structured data | info |

**Rationale:** Critical means that the page cannot appear properly in results, as the base spec defines it.

**Two differences from the base spec:**

- It asks for 50–60 and 150–160 characters. Those are targets, not limits: most good titles fall outside, and a report full of false alarms loses credit. The upper limits stay the same.
- It counts an empty `alt` as an error. In HTML, `alt=""` is the correct way to mark a decorative image, so only a missing attribute is reported.

### 8. Analyses record their modules

**Decision:** `analyses` gets a `modules` column, returned by the API. Existing rows get `security`. The page shows a section per module, and says when the latest analysis did not cover one.

**Rationale:** Without it, an earlier analysis would claim that no SEO issues were found.

## Risks / Trade-offs

- **Sites rendered in the browser are only partly covered** → the finding in decision 1 says so. Playwright comes with the performance module.
- **Some sites answer differently to bots** → the page shows the final URL and status, as today.
- **More requests per analysis**, two at most plus redirects → still a handful, one active analysis per website.
- **HTML controlled by strangers** → size limits, a parser without script execution, and evidence stored as text, capped at 500 characters and rendered as plain text.

## Migration Plan

Run `migration:run`. The migration adds one column with a value for existing rows; its `down` removes the column and the SEO findings.
