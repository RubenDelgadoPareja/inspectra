# analysis-engine Specification

## Purpose
Starting, running and reading website analyses: the queue, the worker, time limits, and safe connections that only reach public addresses.
## Requirements
### Requirement: Owners can start an analysis

The system SHALL start an analysis on `POST /api/websites/:websiteId/analyses` for the owner of the website and process it outside the request.

#### Scenario: Analysis started

- **WHEN** the owner starts an analysis and none is active for that website
- **THEN** the system stores it as `pending`, queues it, and responds `202` with its id and status

#### Scenario: Analysis already active

- **WHEN** the website already has a `pending` or `running` analysis, including when two requests arrive at once
- **THEN** the system responds `409` and creates nothing

#### Scenario: Queue unavailable

- **WHEN** the analysis cannot be queued
- **THEN** the system marks it as `failed` and responds `503`, and a new one can be started

---

### Requirement: Analyses always reach a final status

The system SHALL move each analysis from `pending` to `running` and then to `completed` or `failed`.

#### Scenario: Completed analysis

- **WHEN** all modules finish
- **THEN** the findings and the `completed` status are stored together, with `completedAt`, and the website's `lastAnalysisAt` is updated

#### Scenario: Website cannot be analyzed

- **WHEN** the website cannot be reached, times out, redirects too many times or points to an address that is not allowed
- **THEN** the analysis is `failed` with a reason code that tells these cases apart, and `lastAnalysisAt` does not change

#### Scenario: Time limit

- **WHEN** an analysis runs for more than 30 seconds
- **THEN** it is stopped and marked as `failed` with a timeout reason

#### Scenario: Worker crash

- **WHEN** a worker stops in the middle of an analysis
- **THEN** the analysis is marked as `failed` within a few minutes of a worker being available

#### Scenario: Website deleted during its analysis

- **WHEN** the website is deleted while its analysis is active
- **THEN** its analyses and findings are deleted with it and the worker continues with other work

---

### Requirement: Owners can read a website and its latest analysis

The system SHALL return a website on `GET /api/websites/:websiteId` and its most recent analysis on `GET /api/websites/:websiteId/analyses/latest`.

#### Scenario: Latest analysis

- **WHEN** the owner requests the latest analysis
- **THEN** the system responds `200` with `{ analysis }`, containing its status, dates, failure reason, final URL, status code and findings ordered by severity, or `null` when there is none

---

### Requirement: Analyses are isolated per tenant

The system SHALL answer `404` to any analysis or website request from a user who does not own the website.

#### Scenario: Foreign website

- **WHEN** a user starts or reads an analysis of a website that belongs to someone else
- **THEN** the system responds `404` and starts nothing

---

### Requirement: Outgoing connections only reach public addresses

The system SHALL refuse to connect to any address that is not public when analyzing a website, whatever the hostname or redirect that leads to it.

#### Scenario: Hostname resolving to a private address

- **WHEN** any address of the hostname is loopback, private, link-local, carrier-grade NAT, multicast or reserved, in IPv4 or IPv6
- **THEN** no connection is opened and the analysis fails with a "not allowed" reason

#### Scenario: Redirect to an internal address

- **WHEN** a public website redirects to an internal hostname or a literal private IP
- **THEN** the redirect is not followed and the analysis fails with the same reason

#### Scenario: DNS answer changes

- **WHEN** the hostname resolves to a different address after being checked
- **THEN** the connection still goes to the address that was checked

#### Scenario: Unsupported port

- **WHEN** the website or a redirect uses a port other than 80 or 443
- **THEN** no connection is opened to it and the analysis fails with a specific reason

### Requirement: Downloads are limited

The system SHALL limit the size and time of everything it downloads from an analyzed website, counting the size after decompression.

#### Scenario: Oversized content

- **WHEN** a response exceeds its limit, including a small compressed response that expands beyond it
- **THEN** the system stops reading, closes the connection and continues with what it received

#### Scenario: Body that never ends

- **WHEN** the website sends its body too slowly
- **THEN** the connection is closed when its time limit is reached

#### Scenario: Page built to stall the worker

- **WHEN** the HTML or `robots.txt` is written to take a long time to process
- **THEN** processing stops at its limits and other analyses are not delayed

---

### Requirement: Analyses record the modules they covered

The system SHALL store which modules each analysis covered and return them with the analysis.

#### Scenario: New analysis

- **WHEN** an analysis completes
- **THEN** its modules are `security` and `seo`

#### Scenario: Analysis from before the SEO module

- **WHEN** the latest analysis was made before this module existed
- **THEN** its only module is `security`

