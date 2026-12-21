# authentication Specification

## Purpose
Email and password registration and login issuing JWT access tokens, required by every non-public endpoint.
## Requirements
### Requirement: Email and password registration

The system SHALL allow registration with a unique email and a password, creating a User and automatically provisioning exactly one Workspace owned by that user.

#### Scenario: Successful registration

- **WHEN** a client submits `POST /api/auth/register` with an unused valid email, a password of at least 8 characters, and an optional workspace name
- **THEN** the system persists the user with an Argon2id hash of the password, provisions a workspace with plan `free` and a slug derived from the workspace name (defaulting to the email local part) with a collision suffix, and returns a JWT access token

#### Scenario: Duplicate email

- **WHEN** the submitted email is already registered
- **THEN** the system responds `409 Conflict` and persists nothing

#### Scenario: Invalid payload

- **WHEN** the payload is missing fields, the email is not a valid address, or the password is shorter than 8 characters
- **THEN** the system responds `400` with validation errors and persists nothing

---

### Requirement: Login issues a JWT access token

The system SHALL issue a signed JWT access token (HS256, 7-day expiry, payload `{sub: userId, email}`) to users who authenticate with valid credentials.

#### Scenario: Valid credentials

- **WHEN** a client submits `POST /api/auth/login` with a registered email and the correct password
- **THEN** the system responds `200` with `{ accessToken }`

#### Scenario: Invalid credentials

- **WHEN** the email is unknown or the password does not match
- **THEN** the system responds `401` with a generic error message that does not reveal which field was wrong

---

### Requirement: Protected endpoints require a valid JWT

The system SHALL reject requests to every endpoint other than register, login, and health when they do not carry a valid JWT access token.

#### Scenario: Missing or invalid token

- **WHEN** a request to a protected endpoint carries no `Authorization` header or an expired/tampered token
- **THEN** the system responds `401` and runs no use case

#### Scenario: Valid token

- **WHEN** a request to a protected endpoint carries a valid, unexpired token
- **THEN** the system processes the request with the token's user as the authenticated user

