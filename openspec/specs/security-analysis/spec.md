# security-analysis Specification

## Purpose
Security checks run on each analyzed website: HTTPS, certificate, TLS versions and security headers, and the findings they produce.
## Requirements
### Requirement: Security headers are checked on the final response

The system SHALL report one finding for each missing or ineffective security header, with these severities: `Strict-Transport-Security` and `Content-Security-Policy` critical; `X-Frame-Options` and `X-Content-Type-Options` warning; `Referrer-Policy` and `Permissions-Policy` info.

#### Scenario: Missing headers

- **WHEN** the final response lacks some of these headers
- **THEN** there is one finding per missing header, with its severity

#### Scenario: All headers present

- **WHEN** the final response has effective values for all of them
- **THEN** there are no header findings

#### Scenario: Header present but ineffective

- **WHEN** HSTS has `max-age=0`, the CSP is report-only, or `X-Content-Type-Options` is not `nosniff`
- **THEN** the header is reported and the evidence shows the value received

#### Scenario: Framing controlled by CSP

- **WHEN** `X-Frame-Options` is missing but the CSP includes `frame-ancestors`
- **THEN** there is no finding for `X-Frame-Options`

---

### Requirement: HTTPS is enforced

The system SHALL report a critical finding when the website can be used over plain HTTP.

#### Scenario: HTTP does not redirect

- **WHEN** the `http://` version answers without ending in `https://`
- **THEN** there is a critical finding

#### Scenario: HTTP closed or redirected

- **WHEN** the `http://` version redirects to `https://` or does not accept connections
- **THEN** there is no finding

---

### Requirement: The certificate is valid

The system SHALL report a critical finding when the certificate is expired, self-signed, issued for another host or not trusted.

#### Scenario: Expired certificate

- **WHEN** the website presents an expired certificate
- **THEN** the analysis completes and includes a critical finding that says it expired

#### Scenario: Valid certificate

- **WHEN** the certificate is trusted, current and matches the host
- **THEN** there is no certificate finding

---

### Requirement: Obsolete TLS versions are detected

The system SHALL report a critical finding when the server accepts TLS 1.0 or TLS 1.1.

#### Scenario: Obsolete version accepted

- **WHEN** a TLS 1.0 or 1.1 handshake succeeds
- **THEN** there is one critical finding naming the accepted versions

#### Scenario: Inconclusive probe

- **WHEN** the probe is rejected, reset or times out
- **THEN** there is no finding for that version

---

### Requirement: Findings are actionable

Each finding SHALL include what was found, its impact, how to fix it, a reference link and the evidence observed.

#### Scenario: Finding content

- **WHEN** a finding is stored
- **THEN** it has title, description, severity, impact, recommendation and a reference URL from MDN, OWASP or a similar source

