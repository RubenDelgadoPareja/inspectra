# web-website-analysis Specification

## Purpose
The website page in the web app: starting an analysis, following it while it is active, and reading its findings.
## Requirements
### Requirement: Each website has its own page

The web app SHALL provide `/dashboard/websites/:id`, reachable from the website list, with the website's name, URL and latest analysis.

#### Scenario: Website never analyzed

- **WHEN** the owner opens the page of a website without analyses
- **THEN** the page explains that it has not been analyzed and offers to start the first analysis

#### Scenario: Website not found

- **WHEN** the website does not exist or belongs to someone else
- **THEN** the page shows a not-found message with a link to the dashboard

---

### Requirement: Users can start and follow an analysis

The web app SHALL let users start an analysis and SHALL update its status without a manual reload.

#### Scenario: Analysis in progress

- **WHEN** the user starts an analysis
- **THEN** the page shows that it is queued or running, the button is disabled, and the result appears by itself when it finishes

#### Scenario: Status announced

- **WHEN** the status changes
- **THEN** the change is announced to assistive technology without moving the focus

#### Scenario: Analysis already active

- **WHEN** the analysis was already started from another tab
- **THEN** the page shows that analysis in progress and no error

#### Scenario: Failed analysis

- **WHEN** the analysis fails
- **THEN** the page explains the reason in plain language and offers to try again

---

### Requirement: Users can read the findings

The web app SHALL list the findings of the latest completed analysis grouped by module, from most to least severe, with the number of findings per severity in each module.

#### Scenario: Finding details

- **WHEN** the user opens a finding
- **THEN** they see what was found, why it matters, how to fix it, the evidence and a reference link

#### Scenario: Severity without colour

- **WHEN** a finding is shown
- **THEN** its severity is written as text and does not depend on colour alone

#### Scenario: No findings

- **WHEN** the analysis covered a module and found nothing
- **THEN** its section says that no issues were found in that module

#### Scenario: Module not covered

- **WHEN** the latest completed analysis did not cover a module
- **THEN** its section says so and suggests analyzing again, without claiming that there are no issues

#### Scenario: Untrusted evidence

- **WHEN** the evidence contains HTML or scripts sent by the analyzed website
- **THEN** it is shown as plain text and never executed

