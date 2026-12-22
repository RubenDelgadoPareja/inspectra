import { Finding, FindingSeverity } from '../analysis/analysis';

export interface SecurityObservations {
  /** URL and headers (lowercase names) of the response after redirects */
  readonly finalUrl: string;
  readonly headers: Readonly<Record<string, string | undefined>>;
  /** Final URL of the plain HTTP version, when it does not end in HTTPS */
  readonly insecureUrl: string | null;
  readonly certificateProblem: { host: string; code: string } | null;
  /** Obsolete versions whose handshake succeeded */
  readonly obsoleteTlsVersions: readonly string[];
}

interface CatalogueEntry {
  severity: FindingSeverity;
  title: string;
  description: string;
  impact: string;
  recommendation: string;
  referenceUrl: string;
}

const MDN_HEADERS =
  'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers';

const CATALOGUE = {
  'https-not-enforced': {
    severity: 'critical',
    title: 'The site can be used without HTTPS',
    description:
      'The http:// version of the site answers without redirecting to https://.',
    impact:
      'Anyone on the same network can read or change what visitors send and receive, including passwords.',
    recommendation:
      'Redirect every http:// request to https:// with a permanent (301 or 308) redirect.',
    referenceUrl:
      'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html',
  },
  'invalid-certificate': {
    severity: 'critical',
    title: 'The TLS certificate is not valid',
    description: 'The certificate presented by the server cannot be trusted.',
    impact:
      'Browsers show a full-page security warning, and most visitors leave.',
    recommendation:
      'Install a current certificate, issued by a trusted authority for this exact host, with its complete chain. Automate its renewal.',
    referenceUrl:
      'https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security',
  },
  'obsolete-tls': {
    severity: 'critical',
    title: 'The server accepts obsolete TLS versions',
    description: 'TLS 1.0 and 1.1 were deprecated in 2021 (RFC 8996).',
    impact:
      'Their weak cryptography can expose traffic, and accepting them breaks standards such as PCI DSS.',
    recommendation: 'Accept only TLS 1.2 and TLS 1.3 in the server or CDN.',
    referenceUrl:
      'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html',
  },
  'missing-hsts': {
    severity: 'critical',
    title: 'HTTP Strict Transport Security is not active',
    description:
      'The Strict-Transport-Security header is missing, disabled or not sent over HTTPS.',
    impact:
      'A visitor’s first request can travel over plain HTTP, where an attacker can intercept it.',
    recommendation:
      'Once the whole site works over HTTPS, send "Strict-Transport-Security: max-age=31536000". Add includeSubDomains only if every subdomain supports HTTPS.',
    referenceUrl: `${MDN_HEADERS}/Strict-Transport-Security`,
  },
  'missing-csp': {
    severity: 'critical',
    title: 'There is no Content Security Policy',
    description: 'The response has no enforced Content-Security-Policy header.',
    impact:
      'If an attacker manages to inject a script, nothing stops the browser from running it.',
    recommendation:
      'Define a policy that only allows the sources you use. Try it first with Content-Security-Policy-Report-Only, then enforce it.',
    referenceUrl: `${MDN_HEADERS}/Content-Security-Policy`,
  },
  'missing-frame-protection': {
    severity: 'warning',
    title: 'Other sites can embed this one in a frame',
    description:
      'There is no valid X-Frame-Options header and no frame-ancestors directive in the CSP.',
    impact:
      'Attackers can overlay the site invisibly and trick visitors into clicking on it (clickjacking).',
    recommendation:
      'Send "X-Frame-Options: SAMEORIGIN", or use the frame-ancestors directive in your CSP.',
    referenceUrl: `${MDN_HEADERS}/X-Frame-Options`,
  },
  'missing-content-type-options': {
    severity: 'warning',
    title: 'Browsers may guess file types',
    description: 'The X-Content-Type-Options header is not set to nosniff.',
    impact:
      'A file uploaded as harmless content could be interpreted and run as a script.',
    recommendation: 'Send "X-Content-Type-Options: nosniff" in every response.',
    referenceUrl: `${MDN_HEADERS}/X-Content-Type-Options`,
  },
  'missing-referrer-policy': {
    severity: 'info',
    title: 'There is no Referrer-Policy',
    description:
      'The site relies on the default behaviour of each browser when sharing the referring URL.',
    impact:
      'Older browsers may send full URLs, including private parameters, to other sites.',
    recommendation:
      'Send "Referrer-Policy: strict-origin-when-cross-origin" or a stricter value.',
    referenceUrl: `${MDN_HEADERS}/Referrer-Policy`,
  },
  'missing-permissions-policy': {
    severity: 'info',
    title: 'There is no Permissions-Policy',
    description:
      'The site does not declare which browser features it and its embedded content may use.',
    impact:
      'Embedded third-party content could ask for features such as the camera or location.',
    recommendation:
      'Turn off what you do not use, for example "Permissions-Policy: camera=(), microphone=(), geolocation=()".',
    referenceUrl: `${MDN_HEADERS}/Permissions-Policy`,
  },
} satisfies Record<string, CatalogueEntry>;

export type SecurityFindingKey = keyof typeof CATALOGUE;

const MAX_EVIDENCE_LENGTH = 500;

const CERTIFICATE_PROBLEMS: Record<string, string> = {
  CERT_HAS_EXPIRED: 'the certificate has expired',
  CERT_NOT_YET_VALID: 'the certificate is not valid yet',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'the certificate is self-signed',
  SELF_SIGNED_CERT_IN_CHAIN: 'the chain contains an untrusted root',
  ERR_TLS_CERT_ALTNAME_INVALID: 'the certificate was issued for another host',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'the certificate chain is incomplete',
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: 'the issuer is not trusted',
};

export function evaluateSecurity(seen: SecurityObservations): Finding[] {
  const findings: Finding[] = [];
  const report = (key: SecurityFindingKey, evidence: string | null) =>
    findings.push({
      module: 'security',
      key,
      ...CATALOGUE[key],
      evidence: evidence?.slice(0, MAX_EVIDENCE_LENGTH) ?? null,
    });
  /** Shows the value received when the header is present but ineffective. */
  const reportHeader = (key: SecurityFindingKey, name: string) => {
    const value = seen.headers[name.toLowerCase()];
    report(key, value === undefined ? null : `${name}: ${value}`);
  };

  if (seen.insecureUrl) {
    report('https-not-enforced', `Answered at ${seen.insecureUrl}`);
  }
  if (seen.certificateProblem) {
    const { host, code } = seen.certificateProblem;
    report(
      'invalid-certificate',
      `${host}: ${CERTIFICATE_PROBLEMS[code] ?? 'the certificate is not trusted'} (${code})`,
    );
  }
  if (seen.obsoleteTlsVersions.length > 0) {
    report('obsolete-tls', `Accepted: ${seen.obsoleteTlsVersions.join(', ')}`);
  }

  const { headers } = seen;
  const csp = headers['content-security-policy'];

  if (!isHstsActive(seen)) {
    reportHeader('missing-hsts', 'Strict-Transport-Security');
  }
  if (!csp?.trim()) {
    reportHeader('missing-csp', 'Content-Security-Policy-Report-Only');
  }
  if (!isFramingRestricted(headers['x-frame-options'], csp)) {
    reportHeader('missing-frame-protection', 'X-Frame-Options');
  }
  if (firstValue(headers['x-content-type-options']) !== 'nosniff') {
    reportHeader('missing-content-type-options', 'X-Content-Type-Options');
  }
  if (!headers['referrer-policy']?.trim()) {
    reportHeader('missing-referrer-policy', 'Referrer-Policy');
  }
  if (!headers['permissions-policy']?.trim()) {
    reportHeader('missing-permissions-policy', 'Permissions-Policy');
  }

  return findings;
}

/** Browsers ignore HSTS over HTTP, and max-age=0 turns it off. */
function isHstsActive({ finalUrl, headers }: SecurityObservations): boolean {
  const hasMaxAge = firstValue(headers['strict-transport-security'])
    .split(';')
    .map((directive) => /^max-age\s*=\s*("?)(\d+)\1$/i.exec(directive.trim()))
    .some((match) => Number(match?.[2]) > 0);
  return finalUrl.startsWith('https:') && hasMaxAge;
}

/** frame-ancestors supersedes X-Frame-Options in every current browser. */
function isFramingRestricted(
  xFrameOptions: string | undefined,
  csp: string | undefined,
): boolean {
  if (/(^|[;,])\s*frame-ancestors(\s|;|,|$)/i.test(csp ?? '')) return true;

  const values = new Set(
    (xFrameOptions ?? '').split(',').map((v) => v.trim().toLowerCase()),
  );
  // Browsers block framing when known values are mixed with different ones
  const effective = [
    'deny',
    'sameorigin',
    ...(values.size > 1 ? ['allowall'] : []),
  ];
  return effective.some((value) => values.has(value));
}

/** Repeated headers arrive joined with commas; the first value applies. */
function firstValue(value: string | undefined): string {
  return (value ?? '').split(',')[0].trim().toLowerCase();
}
