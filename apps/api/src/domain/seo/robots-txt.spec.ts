import {
  declaredSitemaps,
  findBlockingRule,
  looksLikeRobotsTxt,
} from './robots-txt';

const blocked = (rules: string, path = '/', agent = '*') =>
  findBlockingRule(`User-agent: ${agent}\n${rules}`, `https://a.com${path}`);

describe('findBlockingRule', () => {
  it.each([
    ['Disallow: /', '/', true],
    ['Disallow:', '/', false],
    ['Disallow: /private', '/private/x', true],
    ['Disallow: /private', '/public', false],
    ['Disallow: /\nAllow: /shop', '/shop/1', false],
    ['Allow: /\nDisallow: /shop', '/shop', true],
    ['Disallow: /a\nAllow: /a', '/a', false],
    ['Allow: /a\nDisallow: /a', '/a', false],
    ['Disallow: /*.pdf$', '/x/file.pdf', true],
    ['Disallow: /*.pdf$', '/file.pdf?v=1', false],
    ['Disallow: /*?', '/x?y=1', true],
    ['Disallow: /a*b*c', '/a1b2c3', true],
    ['Disallow: /a*b*c', '/a1c2b3', false],
    ['Disallow: /ab*b$', '/ab', false],
    ['Disallow: /$', '/', true],
    ['Disallow: /$', '/x', false],
    ['Disallow: *', '/x', true],
    ['Disallow: /café', '/caf%C3%A9', true],
    ['Disallow: /caf%c3%a9', '/café', true],
    ['Disallow: / # all', '/x', true],
    ['disallow : /', '/x', true],
  ])('%j on %s: blocked %s', (rules, path, expected) => {
    expect(blocked(rules, path) !== null).toBe(expected);
  });

  it('names the rule', () => {
    expect(blocked('Disallow: /\nDisallow: /shop', '/shop')).toBe(
      'Disallow: /shop',
    );
  });

  it('prefers the rules for Googlebot over the general ones', () => {
    const url = 'https://a.com/';
    const general = 'User-agent: *\nDisallow: /\n';
    expect(
      findBlockingRule(`${general}User-agent: Googlebot/2.1\nAllow: /`, url),
    ).toBeNull();
    expect(
      findBlockingRule(`${general}User-agent: googlebot\nDisallow:`, url),
    ).toBeNull();
    expect(
      findBlockingRule(`${general}User-agent: Googlebot-Image\nAllow: /`, url),
    ).not.toBeNull();
    expect(blocked('Disallow: /', '/', 'OtherBot')).toBeNull();
  });

  it('merges groups and shares rules between consecutive agents', () => {
    const content =
      'User-agent: x\nUser-agent: googlebot\nDisallow: /a\n\nUser-agent: googlebot\nDisallow: /b';
    expect(findBlockingRule(content, 'https://a.com/a')).not.toBeNull();
    expect(findBlockingRule(content, 'https://a.com/b')).not.toBeNull();
  });

  it('is fast with hostile patterns', () => {
    const start = Date.now();
    const path = '/' + 'a'.repeat(2_000);
    blocked(`Disallow: /${'*a'.repeat(250_000)}b`, path);
    blocked('Disallow: /*a*a*b\n'.repeat(28_000), path);
    blocked('User-agent: x\n'.repeat(18_000) + 'Allow: /\n'.repeat(27_000));
    expect(Date.now() - start).toBeLessThan(1_500);
  });
});

it('reads the declared sitemaps', () => {
  expect(
    declaredSitemaps('\ufeffSitemap: https://a.com/s.xml\r\nSITEMAP:/b.xml'),
  ).toEqual(['https://a.com/s.xml', '/b.xml']);
});

it('tells robots.txt from a web page', () => {
  expect(looksLikeRobotsTxt('User-agent: *')).toBe(true);
  expect(looksLikeRobotsTxt('<html style="a: b">')).toBe(false);
});
