import { evaluateSecurity, SecurityObservations } from './security-findings';

const goodHeaders = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'content-security-policy': "default-src 'self'",
  'x-frame-options': 'SAMEORIGIN',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=()',
};

const observe = (
  overrides: Partial<SecurityObservations> = {},
  headers: Record<string, string | undefined> = {},
): SecurityObservations => ({
  finalUrl: 'https://example.com/',
  headers: { ...goodHeaders, ...headers },
  insecureUrl: null,
  certificateProblem: null,
  obsoleteTlsVersions: [],
  ...overrides,
});

const evaluate = (...args: Parameters<typeof observe>) =>
  evaluateSecurity(observe(...args)).map(({ key, evidence }) => [
    key,
    evidence,
  ]);

describe('evaluateSecurity', () => {
  it('finds nothing on a well-configured site', () => {
    expect(evaluate()).toEqual([]);
  });

  it('reports each missing header with the severity of the base spec', () => {
    const findings = evaluateSecurity(observe({ headers: {} }));
    expect(findings.map((f) => [f.key, f.severity])).toEqual([
      ['missing-hsts', 'critical'],
      ['missing-csp', 'critical'],
      ['missing-frame-protection', 'warning'],
      ['missing-content-type-options', 'warning'],
      ['missing-referrer-policy', 'info'],
      ['missing-permissions-policy', 'info'],
    ]);
    for (const finding of findings) {
      expect(finding.module).toBe('security');
      expect(finding.evidence).toBeNull();
      expect(finding.referenceUrl).toMatch(/^https:\/\//);
      expect(finding.recommendation).not.toBe('');
    }
  });

  it.each([
    ['strict-transport-security', 'max-age=0', 'missing-hsts'],
    ['strict-transport-security', 'includeSubDomains', 'missing-hsts'],
    ['strict-transport-security', 'x-max-age=31536000', 'missing-hsts'],
    ['strict-transport-security', 'max-age=1year', 'missing-hsts'],
    ['x-content-type-options', 'sniff', 'missing-content-type-options'],
    ['x-frame-options', 'ALLOW-FROM https://a.com', 'missing-frame-protection'],
  ])('shows an ineffective %s: %s', (name, value, key) => {
    const [[foundKey, evidence]] = evaluate({}, { [name]: value });
    expect(foundKey).toBe(key);
    expect(evidence).toContain(value);
  });

  it('ignores HSTS sent over plain HTTP', () => {
    expect(evaluate({ finalUrl: 'http://example.com/' })).toEqual([
      ['missing-hsts', expect.stringContaining('max-age=31536000')],
    ]);
  });

  it('does not accept a report-only CSP', () => {
    expect(
      evaluate(
        {},
        {
          'content-security-policy': undefined,
          'content-security-policy-report-only': "default-src 'self'",
        },
      ),
    ).toEqual([
      [
        'missing-csp',
        "Content-Security-Policy-Report-Only: default-src 'self'",
      ],
    ]);
  });

  it.each([
    "frame-ancestors 'none'",
    "default-src 'self'; frame-ancestors 'self'",
    "default-src 'self', frame-ancestors 'self'",
  ])('accepts framing control through the CSP: %s', (csp) => {
    expect(
      evaluate(
        {},
        { 'x-frame-options': undefined, 'content-security-policy': csp },
      ),
    ).toEqual([]);
  });

  it.each([
    ['strict-transport-security', 'includeSubDomains; Max-Age="31536000"'],
    ['x-frame-options', 'ALLOW-FROM https://a.com, DENY'],
  ])('accepts %s: %s', (name, value) => {
    expect(evaluate({}, { [name]: value })).toEqual([]);
  });

  it('accepts repeated and differently cased values', () => {
    expect(
      evaluate(
        {},
        {
          'x-content-type-options': 'NoSniff, nosniff',
          'x-frame-options': 'deny',
          'strict-transport-security': 'Max-Age="600"',
        },
      ),
    ).toEqual([]);
  });

  it('reports HTTPS, certificate and TLS problems as critical', () => {
    const findings = evaluateSecurity(
      observe({
        insecureUrl: 'http://example.com/',
        certificateProblem: { host: 'example.com', code: 'CERT_HAS_EXPIRED' },
        obsoleteTlsVersions: ['TLS 1.0', 'TLS 1.1'],
      }),
    );
    expect(findings.map((f) => [f.key, f.severity, f.evidence])).toEqual([
      ['https-not-enforced', 'critical', 'Answered at http://example.com/'],
      [
        'invalid-certificate',
        'critical',
        'example.com: the certificate has expired (CERT_HAS_EXPIRED)',
      ],
      ['obsolete-tls', 'critical', 'Accepted: TLS 1.0, TLS 1.1'],
    ]);
  });

  it('describes unknown certificate problems and limits the evidence', () => {
    const [[, certificate]] = evaluate({
      certificateProblem: { host: 'example.com', code: 'OTHER' },
    });
    expect(certificate).toBe(
      'example.com: the certificate is not trusted (OTHER)',
    );
    const [[, header]] = evaluate({}, { 'x-frame-options': 'x'.repeat(5000) });
    expect(header).toHaveLength(500);
  });
});
