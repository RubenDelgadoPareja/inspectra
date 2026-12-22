# seo-analysis Specification

## Purpose
SEO checks run on each analyzed page: indexing, canonical, redirects, robots.txt, sitemap, on-page content and sharing tags, and the findings they produce.
## Requirements
### Requirement: Indexing problems are detected

The system SHALL report a critical finding when search engines are told not to index or not to fetch the page.

#### Scenario: Page marked as noindex

- **WHEN** the `robots` or `googlebot` meta tag, or the `X-Robots-Tag` header, contains `noindex` or `none`
- **THEN** there is a critical finding, and the evidence shows where it was found

#### Scenario: Page blocked by robots.txt

- **WHEN** the rules that apply to Googlebot in `robots.txt` disallow the final URL
- **THEN** there is a critical finding, and the evidence shows the rule

#### Scenario: Links not followed

- **WHEN** the page has `nofollow` in the same places
- **THEN** there is a warning

---

### Requirement: Technical SEO is checked

The system SHALL check the canonical URL, the redirects, `robots.txt` and the sitemap.

#### Scenario: Canonical

- **WHEN** the canonical is missing, points to another page, or there are several that differ
- **THEN** there is a finding for that case, and the evidence shows the URLs received

#### Scenario: Equivalent canonical

- **WHEN** the canonical is relative, or differs from the final URL only in its fragment
- **THEN** it counts as pointing to the page itself

#### Scenario: Redirect chain

- **WHEN** the registered URL needs two or more redirects to reach the final page
- **THEN** there is a warning with the number of redirects

#### Scenario: robots.txt or sitemap not found

- **WHEN** `robots.txt` answers with a 4xx status, or neither a sitemap declared in it nor `/sitemap.xml` is a valid sitemap
- **THEN** there is an info finding for each

#### Scenario: Inconclusive request

- **WHEN** the request for `robots.txt` or the sitemap times out or leads to an address that is not allowed
- **THEN** there is no finding for it and the analysis continues

---

### Requirement: On-page SEO is checked

The system SHALL check the title, description, headings, images, Open Graph tags and structured data of the page.

#### Scenario: Title and description

- **WHEN** the title or description is missing, empty, or outside 30–60 and 70–160 characters respectively
- **THEN** there is a finding, and for lengths the evidence shows the text and its length

#### Scenario: Titles inside icons

- **WHEN** an SVG in the page contains `<title>` elements
- **THEN** they are not taken as the title of the page

#### Scenario: Headings

- **WHEN** the page has no H1, an empty H1, more than one H1, or skips a heading level
- **THEN** there is a finding for that case

#### Scenario: Images

- **WHEN** some images have no `alt` attribute
- **THEN** there is one warning with how many and some examples, and images with an empty `alt` are not counted

#### Scenario: Social and structured data

- **WHEN** `og:title`, `og:description` or `og:image` is missing, or the page has no JSON-LD, microdata or RDFa
- **THEN** there is one info finding for Open Graph naming the missing tags, and another for structured data

---

### Requirement: SEO findings are only reported on solid grounds

The system SHALL NOT report missing content that it could not have seen.

#### Scenario: Error page or other content

- **WHEN** the final status is any other outside 2xx, or the response is not HTML
- **THEN** there is one SEO finding that explains it and no other SEO finding

#### Scenario: Access denied

- **WHEN** the final status is 401, 403 or 429
- **THEN** the only SEO finding is a warning that the page could not be read, which does not claim that search engines are blocked

#### Scenario: Content rendered by JavaScript

- **WHEN** the HTML has scripts and almost no visible text
- **THEN** there is a warning that the content depends on JavaScript, and none about headings or images

#### Scenario: Page over the size limit

- **WHEN** the page is larger than the download limit
- **THEN** the part received is evaluated and nothing is reported as missing

