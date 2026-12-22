import { Injectable } from '@nestjs/common';
import { SiteInspection, SiteInspector } from '../../domain/ports/analysis';
import { declaredSitemaps } from '../../domain/seo/robots-txt';
import { SeoObservations } from '../../domain/seo/seo-findings';
import { fetchRobotsTxt, hasValidSitemap } from './crawl-files';
import { parsePage } from './html-parser';
import { SafeClient, SafeResponse } from './safe-client';

/** Well above the largest home pages measured (912 KB) */
const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const CRAWL_FILES_TIMEOUT_MS = 10_000;
const OBSOLETE_VERSIONS = [
  ['TLSv1', 'TLS 1.0'],
  ['TLSv1.1', 'TLS 1.1'],
] as const;

@Injectable()
export class HttpSiteInspector implements SiteInspector {
  constructor(private readonly client: SafeClient) {}

  async inspect(url: string, signal: AbortSignal): Promise<SiteInspection> {
    const response = await this.client.get(url, signal, MAX_PAGE_BYTES);
    const [insecureUrl, obsoleteTlsVersions, seo] = await Promise.all([
      response.url.startsWith('http:')
        ? response.url
        : this.findInsecureUrl(url, signal),
      this.findObsoleteTls(response.url, signal),
      this.observeSeo(url, response, signal),
    ]);

    return {
      finalUrl: response.url,
      statusCode: response.statusCode,
      headers: response.headers,
      certificateProblem: response.certificateProblem,
      insecureUrl,
      obsoleteTlsVersions,
      seo,
    };
  }

  /** Null when the server started to answer but its page could not be read. */
  private async observeSeo(
    requestedUrl: string,
    response: SafeResponse,
    signal: AbortSignal,
  ): Promise<SeoObservations | null> {
    const { url: finalUrl, statusCode, headers, redirects, body } = response;
    const isPage =
      statusCode >= 200 &&
      statusCode <= 299 &&
      /^\s*(text\/html|application\/xhtml\+xml|$)/i.test(
        headers['content-type'] ?? '',
      );
    const seen = {
      requestedUrl,
      finalUrl,
      statusCode,
      headers,
      redirects,
      page: null,
      robotsTxt: null,
      hasSitemap: null,
    };
    if (!isPage) return seen;
    if (!body || (body.truncated && body.bytes.length === 0)) return null;

    // Shared by both files, so slow ones cannot use up the whole analysis
    const limit = AbortSignal.any([
      signal,
      AbortSignal.timeout(CRAWL_FILES_TIMEOUT_MS),
    ]);
    const { origin } = new URL(finalUrl);
    const robotsTxt = await fetchRobotsTxt(this.client, origin, limit);
    const [declared] =
      robotsTxt?.status === 'found' ? declaredSitemaps(robotsTxt.content) : [];
    const found = await hasValidSitemap(this.client, origin, declared, limit);

    return {
      ...seen,
      page: parsePage(body, headers['content-type'], finalUrl),
      robotsTxt,
      // An unread robots.txt could have declared a sitemap elsewhere
      hasSitemap: robotsTxt === null && !found ? null : found,
    };
  }

  /** Where plain HTTP ends up, or null if it is closed or reaches HTTPS. */
  private async findInsecureUrl(
    url: string,
    signal: AbortSignal,
  ): Promise<string | null> {
    const plain = new URL(url);
    plain.protocol = 'http:';
    plain.port = '';
    try {
      const { url: finalUrl } = await this.client.get(plain.href, signal);
      return finalUrl.startsWith('http:') ? finalUrl : null;
    } catch {
      return null;
    }
  }

  private async findObsoleteTls(
    finalUrl: string,
    signal: AbortSignal,
  ): Promise<string[]> {
    if (!finalUrl.startsWith('https:')) return [];
    const accepted = await Promise.all(
      OBSOLETE_VERSIONS.map(([version]) =>
        this.client.acceptsTlsVersion(finalUrl, version, signal),
      ),
    );
    return OBSOLETE_VERSIONS.filter((_, i) => accepted[i]).map(([, n]) => n);
  }
}
