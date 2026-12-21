import { isIP } from 'node:net';
import { InvalidUrlError } from './errors';

const MAX_URL_LENGTH = 2048;

/**
 * Validated, normalized URL value object.
 *
 * Rules (openspec/changes/workspace-website-management, design decision 4):
 * - scheme must be http or https; https is assumed when missing
 * - host is lowercased; localhost and *.localhost are rejected
 * - literal IPs (IPv4/IPv6, which covers private/reserved ranges) are rejected
 * - credentials (user:pass@host) are rejected
 * - fragments and trailing slashes are dropped
 * - query strings are preserved; www. is preserved as typed
 * - syntactic only: hostnames are not resolved, so whatever fetches the URL
 *   must check the destination address itself
 * - at most 2048 characters after normalization
 */
export class Url {
  private constructor(public readonly value: string) {}

  static create(input: string): Url {
    const reasons: string[] = [];
    let candidate = input.trim();

    if (candidate.length === 0) {
      throw new InvalidUrlError(['URL is required']);
    }

    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
      candidate = `https://${candidate}`;
    }

    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new InvalidUrlError(['URL is not a valid absolute URL']);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      reasons.push(
        `Scheme must be http or https, got "${parsed.protocol.replace(':', '')}"`,
      );
    }

    if (parsed.username !== '' || parsed.password !== '') {
      reasons.push('URL must not contain credentials');
    }

    // A trailing dot is the DNS root ("localhost." resolves like "localhost")
    const hostname = parsed.hostname.replace(/\.$/, '');
    if (hostname.length === 0) {
      reasons.push('Host is required');
    }
    if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
      reasons.push('Localhost URLs are not allowed');
    }
    if (isLiteralIp(hostname)) {
      reasons.push('Literal IP addresses are not allowed');
    }

    const normalized =
      `${parsed.protocol}//${parsed.host}` +
      `${stripTrailingSlashes(parsed.pathname)}` +
      `${parsed.search}`;

    if (normalized.length > MAX_URL_LENGTH) {
      reasons.push(`URL exceeds ${MAX_URL_LENGTH} characters`);
    }

    if (reasons.length > 0) {
      throw new InvalidUrlError(reasons);
    }

    return new Url(normalized);
  }
}

// A loop, not /\/+$/, whose backtracking is quadratic on long slash runs
function stripTrailingSlashes(path: string): string {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') {
    end--;
  }
  return path.slice(0, end);
}

function isLiteralIp(hostname: string): boolean {
  return isIP(hostname.replace(/^\[|\]$/g, '')) !== 0;
}
