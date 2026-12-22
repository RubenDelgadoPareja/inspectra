## ADDED Requirements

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
