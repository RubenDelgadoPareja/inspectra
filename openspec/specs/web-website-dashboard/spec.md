# web-website-dashboard Specification

## Purpose
Viewing, adding and deleting the workspace's websites from the browser.
## Requirements
### Requirement: The dashboard lists the workspace's websites

The web app SHALL show the workspace name and all of its websites on `/dashboard`.

#### Scenario: Workspace with websites

- **WHEN** a user with websites opens `/dashboard`
- **THEN** each website shows its name, its URL and its last analysis date, or "Not analyzed yet" when there is none; a website without a name shows its URL as the title

#### Scenario: Empty workspace

- **WHEN** the workspace has no websites
- **THEN** the dashboard explains that there are none yet and invites the user to add the first one

#### Scenario: Loading failure

- **WHEN** the websites cannot be loaded because the API is unavailable
- **THEN** the dashboard shows an error with a retry option instead of an empty list

---

### Requirement: Users can add a website

The web app SHALL let the user add a website with a URL and an optional name.

#### Scenario: Website added

- **WHEN** the user submits a valid URL, with or without a scheme
- **THEN** the website appears in the list with its normalized URL and the form is cleared

#### Scenario: Rejected URL

- **WHEN** the API rejects the URL
- **THEN** the form shows the reason next to the URL field and keeps what the user typed

---

### Requirement: Users can delete a website after confirming

The web app SHALL require confirmation before permanently deleting a website.

#### Scenario: Deletion confirmed

- **WHEN** the user chooses to delete a website and confirms in a dialog that names it and warns that this cannot be undone
- **THEN** the website is deleted and disappears from the list

#### Scenario: Deletion cancelled

- **WHEN** the user cancels or presses Escape
- **THEN** nothing is deleted and focus returns to the delete button

#### Scenario: Website already deleted

- **WHEN** the website no longer exists because it was deleted elsewhere
- **THEN** the list refreshes without it and no error is shown

#### Scenario: Deletion fails

- **WHEN** the API is unavailable during a deletion
- **THEN** the website stays in the list and the user sees an error message

