import { parsePage } from './html-parser';

const parse = (
  html: string | Buffer,
  { type = 'text/html', truncated = false } = {},
) =>
  parsePage({ bytes: Buffer.from(html), truncated }, type, 'https://a.com/b/');

it('reads a complete page', () => {
  const page = parse(`<!doctype html><html><head>
    <TITLE> My &amp; title\n </TITLE>
    <meta name="Description" content=" About  us ">
    <meta name="robots" content="noindex"><meta name="googlebot" content="nofollow">
    <meta property="og:title" content="T"><meta property="og:image" content="">
    <link rel="stylesheet canonical" href="../c">
    <script type="application/ld+json">{"a":"<h1>no</h1>"}</script>
    </head><body><h1>Big <b>news</b>paper</h1><h2><img src="x" alt="Logo"></h2>
    <p>Hello</p><script>let a = "<h1>no</h1>"</script></body></html>`);
  expect(page).toEqual({
    title: 'My & title',
    description: 'About us',
    robots: [
      { name: 'robots', content: 'noindex' },
      { name: 'googlebot', content: 'nofollow' },
    ],
    canonicals: ['https://a.com/c'],
    headings: [
      { level: 1, text: 'Big newspaper' },
      { level: 2, text: 'Logo' },
    ],
    imagesWithoutAlt: { count: 0, examples: [] },
    openGraph: ['og:title'],
    hasStructuredData: true,
    hasScripts: true,
    visibleTextLength: 'Bignewspaper'.length + 'Hello'.length,
    truncated: false,
  });
});

it('ignores SVG titles, templates and noscript', () => {
  const page = parse(
    '<svg><title>Icon</title></svg><template><h1>t</h1></template><noscript><img src=p></noscript><title>Real</title>',
  );
  expect(page.title).toBe('Real');
  expect(page.headings).toEqual([]);
  expect(page.imagesWithoutAlt.count).toBe(0);
});

it('takes the first title and resolves the canonical against <base>', () => {
  const page = parse(
    '<title>One</title><title>Two</title><base href="https://b.com/x/"><link rel=canonical href="y">',
  );
  expect(page.title).toBe('One');
  expect(page.canonicals).toEqual(['https://b.com/x/y']);
});

it('counts only images that need a text', () => {
  const page = parse(
    '<img src=1><img src=2 alt><img src=3 alt=""><img src=4 role=presentation><img src=5 aria-hidden=true><img src=6 aria-label=x><img>',
  );
  expect(page.imagesWithoutAlt).toEqual({
    count: 2,
    examples: ['1', '(no src)'],
  });
});

it('detects microdata and RDFa', () => {
  expect(parse('<div itemscope>').hasStructuredData).toBe(true);
  expect(parse('<div typeof="Person">').hasStructuredData).toBe(true);
  expect(parse('<div>').hasStructuredData).toBe(false);
});

it.each([
  ['the header', '<title>caf\xe9</title>', 'text/html; charset=ISO-8859-1'],
  [
    'the page',
    '<meta charset="windows-1252"><title>caf\xe9</title>',
    'text/html',
  ],
])('uses the charset of %s', (_from, html, type) => {
  expect(parse(Buffer.from(html, 'latin1'), { type }).title).toBe('café');
});

it('falls back to UTF-8 with unknown charsets', () => {
  expect(parse('<title>café</title>', { type: 'x; charset=nope' }).title).toBe(
    'café',
  );
});

it('survives broken HTML', () => {
  expect(parse('</p><h1>a<h2>b</h1><title>t').title).toBe('t');
  expect(parse('').headings).toEqual([]);
});

it('does not trust a title that was cut short', () => {
  const page = parse('<h1>x</h1><title>Half a ti', { truncated: true });
  expect(page).toMatchObject({ title: null, truncated: true });
});

it('stops on pages nested to stall the parser', () => {
  const start = Date.now();
  for (const tag of ['<b>', '<b></i>', '<p><a>', '<svg>']) {
    const page = parse(`<title>t</title>${tag.repeat(2e6 / tag.length)}`);
    expect(page).toMatchObject({ title: 't', truncated: true });
  }
  parse('<h1>a'.repeat(4e5));
  parse('<img src=x>'.repeat(2e5));
  expect(Date.now() - start).toBeLessThan(4_000);
});
