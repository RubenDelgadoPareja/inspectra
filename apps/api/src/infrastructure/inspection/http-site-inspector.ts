import { Injectable } from '@nestjs/common';
import { SiteInspection, SiteInspector } from '../../domain/ports/analysis';
import { SafeClient } from './safe-client';

const OBSOLETE_VERSIONS = [
  ['TLSv1', 'TLS 1.0'],
  ['TLSv1.1', 'TLS 1.1'],
] as const;

@Injectable()
export class HttpSiteInspector implements SiteInspector {
  constructor(private readonly client: SafeClient) {}

  async inspect(url: string, signal: AbortSignal): Promise<SiteInspection> {
    const response = await this.client.get(url, signal);
    const [insecureUrl, obsoleteTlsVersions] = await Promise.all([
      response.url.startsWith('http:')
        ? response.url
        : this.findInsecureUrl(url, signal),
      this.findObsoleteTls(response.url, signal),
    ]);

    return {
      finalUrl: response.url,
      statusCode: response.statusCode,
      headers: response.headers,
      certificateProblem: response.certificateProblem,
      insecureUrl,
      obsoleteTlsVersions,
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
