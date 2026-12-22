## MODIFIED Requirements

### Requirement: SEO Analysis

The system SHALL evaluate SEO signals from the HTML sent by the server, and from the fully rendered DOM once the browser engine is available.

#### Technical SEO checks
- robots.txt and sitemap.xml presence and validity
- Canonical tags — presence and self-referencing
- Meta robots — noindex / nofollow detection
- URL structure — length, special characters, parameters
- Redirect chains — 301/302 detection
- Hreflang — presence for multi-language sites

#### On-page SEO checks
- `<title>` — presence, length (30–60 chars), uniqueness
- Meta description — presence, length (70–160 chars)
- H1 — exactly one, not empty
- Heading hierarchy — logical Hx order
- Image alt attributes — missing detection; an empty value marks a decorative image
- Open Graph tags — og:title, og:description, og:image
- Schema.org / structured data — presence detection

#### Scenario: Generate SEO findings
- **WHEN** the SEO module completes analysis
- **THEN** each detected issue is stored as a Finding with severity, impact, and recommendation
- **AND** an SEO score (0–100) is computed
