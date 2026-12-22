import { evaluateSeo, PageContent, SeoObservations } from './seo-findings';

const goodPage: PageContent = {
  title: 'Handmade oak furniture | Example Shop',
  description: 'd'.repeat(120),
  robots: [],
  canonicals: ['https://a.com/'],
  headings: [
    { level: 1, text: 'Furniture' },
    { level: 2, text: 'Tables' },
    { level: 3, text: 'Oak' },
    { level: 2, text: 'Chairs' },
  ],
  imagesWithoutAlt: { count: 0, examples: [] },
  openGraph: ['og:title', 'og:description', 'og:image'],
  hasStructuredData: true,
  hasScripts: true,
  visibleTextLength: 5_000,
  truncated: false,
};
const emptyPage: PageContent = {
  ...goodPage,
  title: null,
  description: null,
  canonicals: [],
  headings: [],
  openGraph: [],
  hasStructuredData: false,
};

const evaluate = (
  page: Partial<PageContent> | null = {},
  overrides: Partial<SeoObservations> = {},
) =>
  evaluateSeo({
    requestedUrl: 'https://a.com',
    finalUrl: 'https://a.com/',
    statusCode: 200,
    headers: { 'content-type': 'text/html' },
    redirects: 1,
    page: page && { ...goodPage, ...page },
    robotsTxt: { status: 'found', content: 'User-agent: *\nDisallow: /x' },
    hasSitemap: true,
    ...overrides,
  });
const keys = (...args: Parameters<typeof evaluate>) =>
  evaluate(...args).map((f) => f.key);
const only = (...args: Parameters<typeof evaluate>) => {
  const findings = evaluate(...args);
  expect(findings).toHaveLength(1);
  const [{ key, severity, evidence }] = findings;
  return [key, severity, evidence];
};

it('finds nothing on a good page', () => {
  expect(evaluate()).toEqual([]);
});

it('reports everything missing, with its texts', () => {
  const findings = evaluate(emptyPage, {
    robotsTxt: { status: 'missing' },
    hasSitemap: false,
  });
  expect(findings.map((f) => [f.key, f.severity])).toEqual([
    ['missing-robots-txt', 'info'],
    ['missing-sitemap', 'info'],
    ['missing-canonical', 'info'],
    ['missing-title', 'critical'],
    ['missing-description', 'warning'],
    ['missing-h1', 'warning'],
    ['missing-open-graph', 'info'],
    ['missing-structured-data', 'info'],
  ]);
  for (const finding of findings) {
    expect(finding.module).toBe('seo');
    expect(finding.referenceUrl).toMatch(/^https:\/\//);
  }
});

it('reports nothing as missing when the page was cut short', () => {
  expect(keys({ ...emptyPage, truncated: true })).toEqual([]);
  expect(keys({ ...emptyPage, truncated: true, visibleTextLength: 0 })).toEqual(
    [],
  );
});

it('reports only the reason when the page cannot be evaluated', () => {
  expect(only(null, { statusCode: 404 })).toEqual([
    'error-status',
    'critical',
    'Status 404 at https://a.com/',
  ]);
  expect(only(null, { statusCode: 403 })).toEqual([
    'access-denied',
    'warning',
    'Status 403 at https://a.com/',
  ]);
  expect(
    only(null, { headers: { 'content-type': 'application/pdf' } }),
  ).toEqual(['not-html', 'warning', 'Content-Type: application/pdf']);
});

it('skips headings and images when the content depends on JavaScript', () => {
  const page = {
    headings: [],
    imagesWithoutAlt: { count: 2, examples: ['/a.png'] },
    visibleTextLength: 20,
  };
  expect(keys(page)).toEqual(['client-rendered']);
  expect(keys({ ...page, hasScripts: false })).toEqual([
    'missing-h1',
    'images-without-alt',
  ]);
});

describe('indexing', () => {
  it('reads directives from the page and from the header', () => {
    const robots = [{ name: 'robots', content: 'noindex' }];
    expect(only({ robots })).toEqual([
      'noindex',
      'critical',
      '<meta name="robots" content="noindex">',
    ]);
    expect(only({}, { headers: { 'x-robots-tag': 'nofollow' } })).toEqual([
      'nofollow',
      'warning',
      'X-Robots-Tag: nofollow',
    ]);
    expect(keys({ robots: [{ name: 'robots', content: 'none' }] })).toEqual([
      'noindex',
      'nofollow',
    ]);
  });

  it('applies robots.txt to the final URL', () => {
    expect(
      only(
        { canonicals: [] },
        {
          finalUrl: 'https://a.com/x',
          page: { ...goodPage, canonicals: ['https://a.com/x'] },
        },
      ),
    ).toEqual(['blocked-by-robots-txt', 'critical', 'Disallow: /x']);
  });

  it('reports a failing robots.txt, and nothing when inconclusive', () => {
    expect(
      only({}, { robotsTxt: { status: 'error', statusCode: 503 } }),
    ).toEqual(['robots-txt-error', 'warning', 'Status 503']);
    expect(keys({}, { robotsTxt: null, hasSitemap: null })).toEqual([]);
  });
});

it('reports redirect chains', () => {
  expect(only({}, { redirects: 2 })).toEqual([
    'redirect-chain',
    'warning',
    '2 redirects from https://a.com to https://a.com/',
  ]);
});

it.each([
  [['https://a.com/#top'], []],
  [['https://a.com/', 'https://a.com/'], []],
  [['https://a.com/other'], ['canonical-elsewhere']],
  [['https://a.com/', 'https://b.com/'], ['conflicting-canonicals']],
])('canonicals %j give %j', (canonicals, expected) => {
  expect(keys({ canonicals })).toEqual(expected);
});

it('reads the canonical of the Link header', () => {
  const headers = {
    link: '</a.css>; rel=preload, <https://a.com/>; rel="canonical"',
  };
  expect(keys({ canonicals: [] }, { headers })).toEqual([]);
});

it.each([
  [{ title: 't'.repeat(29) }, 'title-length'],
  [{ title: 't'.repeat(30) }, undefined],
  [{ title: '🙂'.repeat(60) }, undefined],
  [{ title: 't'.repeat(61) }, 'title-length'],
  [{ title: '' }, 'missing-title'],
  [{ description: 'd'.repeat(69) }, 'description-length'],
  [{ description: 'd'.repeat(70) }, undefined],
  [{ description: 'd'.repeat(160) }, undefined],
  [{ description: 'd'.repeat(161) }, 'description-length'],
])('text limits: %j gives %s', (page, expected) => {
  expect(keys(page)[0]).toBe(expected);
});

it('shows the text and its length', () => {
  expect(only({ title: 'Home' })[2]).toBe('4 characters: Home');
});

it.each([
  [[{ level: 1, text: '' }], 'missing-h1', null],
  [[{ level: 2, text: 'x' }], 'missing-h1', null],
  [
    [
      { level: 1, text: 'a' },
      { level: 1, text: 'b' },
    ],
    'multiple-h1',
    'a · b',
  ],
  [
    [
      { level: 1, text: 'a' },
      { level: 3, text: 'b' },
    ],
    'skipped-heading-level',
    'From H1 "a" to H3 "b"',
  ],
])('headings %j give %s', (headings, key, evidence) => {
  const [found, , shown] = only({ headings });
  expect([found, shown]).toEqual([key, evidence]);
});

it('counts images and names missing Open Graph tags', () => {
  expect(
    only({ imagesWithoutAlt: { count: 5, examples: ['/a.png', '/b.png'] } })[2],
  ).toBe('5 images, such as /a.png, /b.png');
  expect(only({ openGraph: ['og:title'] })[2]).toBe(
    'Missing: og:description, og:image',
  );
});

it('removes characters that the database rejects from the evidence', () => {
  expect(only({ title: 'a\u0000b' })[2]).toBe('3 characters: a b');
});
