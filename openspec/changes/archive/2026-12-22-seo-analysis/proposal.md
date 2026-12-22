**Related Issue:** #18

## Why

An analysis only covers security today. Agencies also need to know whether search engines can find, read and present a client's site, and that is the module with the most weight in the global score. The queue, worker, safe client and findings already exist, so this change adds the checks without new infrastructure.

It is the second of three changes towards the reduced first version: engine and security, SEO, then scoring and the website panel.

## What Changes

- Read the HTML of the analyzed page, with limits on size and time, through the existing safe client
- Add the SEO module: indexing directives, canonical, redirects, `robots.txt`, sitemap, title, description, headings, image alternatives, Open Graph and structured data
- Record which modules each analysis covered, so analyses made before this change are not shown as free of SEO issues
- Group the findings by module on the website page

## Capabilities

### New Capabilities

- `seo-analysis`: The SEO checks on the page, `robots.txt` and the sitemap, and the findings they produce.

### Modified Capabilities

- `analysis-engine`: Limits on downloaded content, and the modules covered by each analysis.
- `web-website-analysis`: Findings are grouped by module.
- `web-analysis-platform`: The SEO requirement matches what this version can check: HTML as sent by the server, wider length ranges, and empty `alt` accepted for decorative images.

## Impact

- `apps/api` — new dependency `htmlparser2` 10; a migration adding `modules` to `analyses`; the safe client can read a limited body
- `apps/web` — the website page shows a Security and an SEO section
- No new services or environment variables
