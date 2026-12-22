import { SiteInspectionError } from '../../domain/shared/errors';
import { HttpSiteInspector } from './http-site-inspector';
import { SafeClient, SafeResponse } from './safe-client';

const signal = new AbortController().signal;
const response = (url: string): SafeResponse => ({
  url,
  statusCode: 200,
  headers: {},
  certificateProblem: null,
});

function makeSut(pages: Record<string, string>, tls: string[] = []) {
  const get = jest.fn((url: string) =>
    pages[url]
      ? Promise.resolve(response(pages[url]))
      : Promise.reject(new SiteInspectionError('unreachable')),
  );
  const acceptsTlsVersion = jest.fn((_url: string, version: string) =>
    Promise.resolve(tls.includes(version)),
  );
  const client = { get, acceptsTlsVersion } as unknown as SafeClient;
  return { sut: new HttpSiteInspector(client), acceptsTlsVersion };
}

describe('HttpSiteInspector', () => {
  it('accepts a site whose HTTP version redirects to HTTPS', async () => {
    const { sut } = makeSut({
      'https://a.com': 'https://www.a.com/',
      'http://a.com/': 'https://www.a.com/',
    });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      finalUrl: 'https://www.a.com/',
      insecureUrl: null,
      obsoleteTlsVersions: [],
    });
  });

  it('accepts a site that closes plain HTTP', async () => {
    const { sut } = makeSut({ 'https://a.com': 'https://a.com/' });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: null,
    });
  });

  it('reports plain HTTP and obsolete versions', async () => {
    const { sut } = makeSut(
      { 'https://a.com': 'https://a.com/', 'http://a.com/': 'http://a.com/' },
      ['TLSv1.1'],
    );
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: 'http://a.com/',
      obsoleteTlsVersions: ['TLS 1.1'],
    });
  });

  it('reports HTTPS that redirects to plain HTTP', async () => {
    const { sut } = makeSut({ 'https://a.com': 'http://b.com/' });
    await expect(sut.inspect('https://a.com', signal)).resolves.toMatchObject({
      insecureUrl: 'http://b.com/',
    });
  });

  it('does not probe TLS on a site without HTTPS', async () => {
    const { sut, acceptsTlsVersion } = makeSut({
      'http://a.com': 'http://a.com/',
      'http://a.com/': 'http://a.com/',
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
