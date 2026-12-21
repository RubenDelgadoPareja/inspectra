# workspace-management Specification

## Purpose
Automatic provisioning of one workspace per user, and its retrieval with tenant isolation.
## Requirements
### Requirement: A workspace is retrievable by its owner

The system SHALL return the authenticated user's workspace (id, name, slug, plan, createdAt) for `GET /api/workspaces`.

#### Scenario: Owner retrieves their workspace

- **WHEN** an authenticated user calls `GET /api/workspaces`
- **THEN** the system responds `200` with the single workspace owned by that user

---

### Requirement: Workspace slugs are unique and collision-safe

The system SHALL generate workspace slugs from the workspace name and guarantee uniqueness by appending a short suffix on collision.

#### Scenario: Two workspaces with colliding slugs

- **WHEN** two users register with workspace names that slugify to the same value
- **THEN** both workspaces persist and their slugs differ (the later one carries a distinguishing suffix)

---

### Requirement: Workspace access is isolated per tenant

The system SHALL reject any request referencing a workspace that is not owned by the authenticated user, without revealing whether the resource exists.

#### Scenario: Foreign workspace identifier

- **WHEN** an authenticated user sends a request whose path references a workspace id owned by another user
- **THEN** the system responds `404 Not Found`

