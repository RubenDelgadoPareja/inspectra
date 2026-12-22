import { SiteInspectionError } from '../../domain/shared/errors';
import { HttpSiteInspector } from './http-site-inspector';
import { SafeClient, SafeResponse } from './safe-client';

const signal = new AbortController().signal;

interface Page {
  url?: string;
  statusCode?: number;
  type?: string;
  body?: string | null;
  truncated?: boolean;
}
const respond = (url: string, page: Page): SafeResponse => ({
  url: page.url ?? url,
  statusCode: page.statusCode ?? 200,
  headers: { 'content-type': page.type ?? 'text/html' },
  certificateProblem: null,
  redirects: 0,
  body: {
    bytes: Buffer.from(page.body ?? ''),
    truncated: page.truncated ?? false,
  },
});

function makeSut(pages: Record<string, Page>, tls: string[] = []) {
  const get = jest.fn((url: string) =>
    pages[url]
      ? Promise.resolve(respond(url, pages[url]))
      : Promise.reject(new SiteInspectionError('unreachable')),
  );
  const acceptsTlsVersion = jest.fn((_url: string, version: string) =>
    Promise.resolve(tls.includes(version)),
  );
  const client = { get, acceptsTlsVersion } as unknown as SafeClient;
  return { sut: new HttpSiteInspector(client), get, acceptsTlsVersion };
}

describe('security observations', () => {
  it('accepts a site whose HTTP version redirects to HTTPS', async () => {
    const { sut } = makeSut({
      'https://a.com': { url: 'https://www.a.com/' },
      'http://a.com/': { url: 'https://www.a.com/' },
    });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      finalUrl: 'https://www.a.com/',
      insecureUrl: null,
      obsoleteTlsVersions: [],
    });
  });

  it('accepts a site that closes plain HTTP', async () => {
    const { sut } = makeSut({ 'https://a.com': { url: 'https://a.com/' } });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: null,
    });
  });

  it('reports plain HTTP and obsolete versions', async () => {
    const { sut } = makeSut(
      { 'https://a.com': { url: 'https://a.com/' }, 'http://a.com/': {} },
      ['TLSv1.1'],
    );
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: 'http://a.com/',
      obsoleteTlsVersions: ['TLS 1.1'],
    });
  });

  it('reports HTTPS that redirects to plain HTTP', async () => {
    const { sut } = makeSut({ 'https://a.com': { url: 'http://b.com/' } });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: 'http://b.com/',
    });
  });

  it('does not probe TLS on a site without HTTPS', async () => {
    const { sut, acceptsTlsVersion } = makeSut({
      'http://a.com': { url: 'http://a.com/' },
    });
    await sut.inspect('http://a.com', signal);
    expect(acceptsTlsVersion).not.toHaveBeenCalled();
  });

  it('fails when the site itself cannot be reached', async () => {
    const { sut } = makeSut({});
    await expect(sut.inspect('https://a.com', signal)).rejects.toMatchObject({
      reason: 'unreachable',
    });
  });
});

describe('SEO observations', () => {
  const HOME = 'https://a.com/';
  const ROBOTS = 'https://a.com/robots.txt';
  const SITEMAP = 'https://a.com/sitemap.xml';
  const home = { [HOME]: { body: '<title>Hi</title>' } };
  const missing: Page = { statusCode: 404 };
  const sitemap: Page = {
    type: 'text/xml',
    body: '<?xml version="1.0"?><urlset xmlns="x">',
  };
  const inspect = async (pages: Record<string, Page>) =>
    (await makeSut(pages).sut.inspect(HOME, signal)).seo;

  it('reads the page, robots.txt and the default sitemap', async () => {
    const content = 'User-agent: *\nDisallow:';
    await expect(
      inspect({
        ...home,
        [ROBOTS]: { type: 'text/plain', body: content },
        [SITEMAP]: sitemap,
      }),
    ).resolves.toMatchObject({
      page: { title: 'Hi' },
      robotsTxt: { status: 'found', content },
      hasSitemap: true,
    });
  });

  it('prefers the declared sitemap and falls back to the default one', async () => {
    const robots = { type: 'text/plain', body: 'Sitemap: https://b.com/s.xml' };
    const { sut, get } = makeSut({
      ...home,
      [ROBOTS]: robots,
      'https://b.com/s.xml': sitemap,
    });
    const { seo } = await sut.inspect(HOME, signal);
    expect(seo?.hasSitemap).toBe(true);
    expect(get.mock.calls.map(([url]) => url)).not.toContain(SITEMAP);

    await expect(
      inspect({
        ...home,
        [ROBOTS]: robots,
        'https://b.com/s.xml': missing,
        [SITEMAP]: sitemap,
      }),
    ).resolves.toMatchObject({ hasSitemap: true });
  });

  it('does not take a web page for robots.txt or a sitemap', async () => {
    const page = { body: '<html><title>Home</title></html>' };
    await expect(
      inspect({ ...home, [ROBOTS]: page, [SITEMAP]: page }),
    ).resolves.toMatchObject({
      robotsTxt: { status: 'missing' },
      hasSitemap: false,
    });
  });

  it.each<[string, Page | undefined, object | null]>([
    ['404', missing, { status: 'missing' }],
    ['503', { statusCode: 503 }, { status: 'error', statusCode: 503 }],
    ['429', { statusCode: 429 }, null],
    ['no answer', undefined, null],
    ['half an answer', { body: 'User-agent', truncated: true }, null],
  ])('robots.txt with %s', async (_case, page, robotsTxt) => {
    const pages = { ...home, [SITEMAP]: missing };
    const seo = await inspect(page ? { ...pages, [ROBOTS]: page } : pages);
    expect(seo?.robotsTxt).toEqual(robotsTxt);
    // Without robots.txt, a sitemap could be declared anywhere
    expect(seo?.hasSitemap).toBe(robotsTxt ? false : null);
  });

  it('does not conclude that a failing sitemap is missing', async () => {
    await expect(
      inspect({ ...home, [ROBOTS]: missing, [SITEMAP]: { statusCode: 500 } }),
    ).resolves.toMatchObject({ hasSitemap: null });
  });

  it.each([{ statusCode: 500 }, { type: 'application/pdf' }])(
    'skips the rest for %j',
    async (page) => {
      const { sut, get } = makeSut({ [HOME]: page });
      const { seo } = await sut.inspect(HOME, signal);
      expect(seo).toMatchObject({ page: null, robotsTxt: null });
      expect(get.mock.calls.map(([url]) => url)).not.toContain(ROBOTS);
    },
  );

  it('leaves SEO out when nothing of the page could be read', async () => {
    await expect(
      inspect({ [HOME]: { body: '', truncated: true } }),
    ).resolves.toBeNull();
  });
});
