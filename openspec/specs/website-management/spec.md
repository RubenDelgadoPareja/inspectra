# website-management Specification

## Purpose
Adding, listing and deleting the monitored websites of a workspace, with URL validation and normalization.
## Requirements
### Requirement: Websites are added to a workspace with validated URLs

The system SHALL validate and normalize the submitted URL before persisting a website, storing it with the workspace's id.

#### Scenario: Valid URL is normalized and stored

- **WHEN** the workspace owner submits `POST /api/workspaces/:workspaceId/websites` with a valid URL and an optional name
- **THEN** the system stores the website with the normalized URL (lowercase scheme and host, no fragment, no trailing slash, query string preserved, at most 2048 characters, scheme defaulting to `https` when missing)

#### Scenario: Unsafe or invalid URL is rejected

- **WHEN** the URL targets `localhost`, a literal IP address (including private and reserved ranges), or a scheme other than http/https
- **THEN** the system responds `400` with the rejection reason and persists nothing

---

### Requirement: Listing a workspace's websites

The system SHALL list all websites of a workspace for its owner, including each website's url, name, createdAt, and lastAnalysisAt.

#### Scenario: Owner lists websites

- **WHEN** the workspace owner calls `GET /api/workspaces/:workspaceId/websites`
- **THEN** the system responds `200` with every website of that workspace, with `lastAnalysisAt` null until analyses exist

#### Scenario: Non-owner lists websites

- **WHEN** an authenticated user calls the endpoint with a workspace id owned by another user
- **THEN** the system responds `404 Not Found`

---

### Requirement: Deleting a website

The system SHALL permanently delete a website on request of the owner of its workspace, cascading to the website's future analyses and findings.

#### Scenario: Owner deletes a website

- **WHEN** the owner of a website's workspace sends `DELETE /api/websites/:websiteId`
- **THEN** the system removes the row and responds `204`

#### Scenario: Non-owner deletes a website

- **WHEN** an authenticated user sends `DELETE /api/websites/:websiteId` for a website belonging to another user's workspace
- **THEN** the system responds `404 Not Found`

