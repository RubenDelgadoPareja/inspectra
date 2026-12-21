# web-session Specification

## Purpose
Registration, login, logout, route protection and session expiry in the web app, with the access token held in an httpOnly cookie.
## Requirements
### Requirement: Visitors can register from the browser

The web app SHALL provide a `/register` page with email, password and an optional workspace name, and SHALL start a session when registration succeeds.

#### Scenario: Successful registration

- **WHEN** a visitor submits an unused valid email and a password of at least 8 characters
- **THEN** the account is created, a session starts, and the user lands on `/dashboard` without logging in again

#### Scenario: Email already registered

- **WHEN** the submitted email already has an account
- **THEN** the form shows that the email is already registered, offers a link to `/login`, and keeps the typed email and workspace name

---

### Requirement: Users can log in from the browser

The web app SHALL provide a `/login` page that starts a session with valid credentials.

#### Scenario: Valid credentials

- **WHEN** a user submits a registered email and its correct password
- **THEN** a session starts and the user lands on `/dashboard`

#### Scenario: Invalid credentials

- **WHEN** the email is unknown or the password is wrong
- **THEN** the form shows one generic message that does not reveal which was wrong, and keeps the typed email

---

### Requirement: The access token is not exposed to browser JavaScript

The web app SHALL store the access token only in an `httpOnly`, `SameSite=Lax` cookie that expires with the token and is `Secure` in production.

#### Scenario: Session cookie attributes

- **WHEN** a session starts
- **THEN** the cookie carries those attributes and does not outlive the token

#### Scenario: Token absent from the client

- **WHEN** an authenticated page is loaded
- **THEN** the token does not appear in the HTML, the serialized component data, `document.cookie` or browser storage

---

### Requirement: The dashboard requires a valid session

The web app SHALL serve the dashboard and run its actions only for users whose token the API accepts.

#### Scenario: Visitor without a session

- **WHEN** a visitor without a session cookie opens `/dashboard`
- **THEN** they are redirected to `/login`

#### Scenario: Expired or rejected token

- **WHEN** the API answers `401` while loading the dashboard or running an action
- **THEN** the session cookie is deleted and the user lands on `/login` with a message that the session expired, without a redirect loop

#### Scenario: Signed-in user opens an auth page

- **WHEN** a user with a valid session opens `/login` or `/register`
- **THEN** they are redirected to `/dashboard`

#### Scenario: Home page

- **WHEN** someone opens `/`
- **THEN** they are redirected to `/dashboard` if they have a session cookie, or to `/login` otherwise

---

### Requirement: Users can log out

The web app SHALL let a signed-in user end the session in their browser.

#### Scenario: Logout

- **WHEN** a user activates "Log out"
- **THEN** the session cookie is deleted, the user lands on `/login`, and opening `/dashboard` again requires logging in

---

### Requirement: Authentication forms are accessible and report failures

Authentication forms SHALL be usable with a keyboard and a screen reader, and SHALL report pending and failed submissions.

#### Scenario: Submission in progress

- **WHEN** a form is being submitted
- **THEN** the submit button is disabled and indicates progress

#### Scenario: Error announced

- **WHEN** a submission fails
- **THEN** the message is announced to assistive technology, and field errors are associated with their field

#### Scenario: API unavailable

- **WHEN** the API cannot be reached or answers with a server error
- **THEN** the form shows a generic message inviting the user to retry, without technical details

