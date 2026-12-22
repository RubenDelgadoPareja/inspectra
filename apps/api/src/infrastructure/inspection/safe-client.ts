import { lookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { isIP, LookupFunction } from 'node:net';
import { PassThrough, Transform } from 'node:stream';
import tls from 'node:tls';
import zlib from 'node:zlib';
import { isPublicAddress } from '../../domain/analysis/public-address';
import { SiteInspectionError } from '../../domain/shared/errors';

interface ResolvedAddress {
  address: string;
  family: number;
}

interface Target {
  /** Without the brackets of a literal IPv6 */
  host: string;
  port: number;
  /** Undefined for literal IPs, which TLS does not allow in SNI */
  servername: string | undefined;
  lookup: LookupFunction;
}

export interface SafeResponse {
  url: string;
  statusCode: number;
  headers: Record<string, string>;
  /** First certificate problem found along the redirects */
  certificateProblem: { host: string; code: string } | null;
  redirects: number;
  /** Null unless requested */
  body: ResponseBody | null;
}

export interface ResponseBody {
  /** Decompressed */
  bytes: Buffer;
  /** The rest was over the limit, too slow, or damaged */
  truncated: boolean;
}

/** Overridable only so tests can use local servers. */
export interface SafeClientOptions {
  resolve: (hostname: string) => Promise<ResolvedAddress[]>;
  isAllowedAddress: (address: string) => boolean;
  allowedPorts: readonly number[];
  connectionTimeoutMs: number;
}

const DEFAULTS: SafeClientOptions = {
  resolve: (hostname) => lookup(hostname, { all: true, order: 'ipv4first' }),
  isAllowedAddress: isPublicAddress,
  allowedPorts: [80, 443],
  connectionTimeoutMs: 10_000,
};

const MAX_REDIRECTS = 5;
const MAX_HEADER_BYTES = 64 * 1024;
const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);
/**
 * Node's 250 ms default gives up on distant servers. Passed on to net.connect,
 * although the http and tls option types do not list it.
 */
const ADDRESS_SELECTION = { autoSelectFamilyAttemptTimeout: 2_000 };
const USER_AGENT = 'InspectraBot/1.0';

/**
 * The only way to connect to analyzed websites. Users choose these addresses,
 * so every connection, including each redirect, is checked against the public
 * address policy and pinned to the addresses that passed the check.
 */
export class SafeClient {
  private readonly options: SafeClientOptions;

  constructor(options: Partial<SafeClientOptions> = {}) {
    this.options = { ...DEFAULTS, ...options };
  }

  /**
   * GETs a URL following redirects. Reads up to `maxBytes` of the final body,
   * counted after decompression, and drops the body when it is 0.
   */
  async get(
    url: string,
    signal: AbortSignal,
    maxBytes = 0,
  ): Promise<SafeResponse> {
    let current = new URL(url);
    let certificateProblem: SafeResponse['certificateProblem'] = null;

    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
      const response = await this.request(current, signal, maxBytes);
      certificateProblem ??= response.certificateProblem;

      const next = redirectTarget(response, current);
      if (!next) return { ...response, certificateProblem, redirects };
      current = next;
    }
    throw new SiteInspectionError('too_many_redirects');
  }

  /**
   * Whether the server completes a handshake with exactly this version.
   * Any failure counts as "no", so inconclusive probes are never reported.
   */
  async acceptsTlsVersion(
    url: string,
    version: tls.SecureVersion,
    signal: AbortSignal,
  ): Promise<boolean> {
    const parsed = new URL(url);
    try {
      return await this.withTimeout(signal, async (limit) => {
        const target = await this.resolveTarget(parsed);
        return handshake(target, version, limit);
      });
    } catch {
      return false;
    }
  }

  private async request(
    url: URL,
    signal: AbortSignal,
    maxBytes: number,
  ): Promise<SafeResponse> {
    const { message, ...response } = await this.withTimeout(
      signal,
      async (limit) => {
        const target = await this.resolveTarget(url);
        return requestHeaders(url, target, limit, maxBytes > 0);
      },
    );
    if (maxBytes === 0 || redirectTarget(response, url)) {
      message.destroy();
      return response;
    }
    // A body that fails halfway still leaves headers worth analyzing
    const body = await readBody(
      message,
      maxBytes,
      AbortSignal.any([
        signal,
        AbortSignal.timeout(this.options.connectionTimeoutMs),
      ]),
    );
    return { ...response, body };
  }

  private async withTimeout<T>(
    signal: AbortSignal,
    work: (limit: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const limit = AbortSignal.any([
      signal,
      AbortSignal.timeout(this.options.connectionTimeoutMs),
    ]);
    try {
      // Enforced here too, in case the work never settles by itself
      return await abortable(work(limit), limit);
    } catch (error) {
      if (limit.aborted) throw new SiteInspectionError('timeout');
      if (error instanceof SiteInspectionError) throw error;
      throw new SiteInspectionError('unreachable', { cause: error });
    }
  }

  private async resolveTarget(url: URL): Promise<Target> {
    const defaultPort = url.protocol === 'https:' ? 443 : 80;
    const port = url.port === '' ? defaultPort : Number(url.port);
    if (!this.options.allowedPorts.includes(port)) {
      throw new SiteInspectionError('unsupported_port');
    }

    const host = url.hostname.replace(/^\[|\]$/g, '');
    const literal = isIP(host);
    // Node skips `lookup` for literal IPs, so they must be checked here
    const addresses = literal
      ? [{ address: host, family: literal }]
      : await this.options.resolve(host);

    if (addresses.length === 0) throw new SiteInspectionError('unreachable');
    if (!addresses.every((a) => this.options.isAllowedAddress(a.address))) {
      throw new SiteInspectionError('blocked_address');
    }

    return {
      host,
      port,
      servername: literal ? undefined : host,
      lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, addresses);
        else callback(null, addresses[0].address, addresses[0].family);
      },
    };
  }
}

function requestHeaders(
  url: URL,
  { host, port, servername, lookup }: Target,
  signal: AbortSignal,
  wantsBody: boolean,
): Promise<SafeResponse & { message: http.IncomingMessage }> {
  return new Promise((resolve, reject) => {
    const secure = url.protocol === 'https:';
    const request = (secure ? https : http).request(
      {
        method: 'GET',
        host,
        port,
        path: `${url.pathname}${url.search}`,
        headers: {
          Host: url.host,
          'User-Agent': USER_AGENT,
          Accept: 'text/html,*/*;q=0.8',
          ...(wantsBody && { 'Accept-Encoding': 'gzip, br' }),
        },
        agent: false,
        lookup,
        signal,
        maxHeaderSize: MAX_HEADER_BYTES,
        ...ADDRESS_SELECTION,
        // Invalid certificates are reported as findings. No secrets are sent
        // and only public headers are read, so nothing is put at risk.
        ...(secure && { servername, rejectUnauthorized: false }),
      },
      (response) => {
        // Errors after this point belong to whoever reads the body
        response.on('error', () => {});
        const socket = response.socket;
        const code =
          socket instanceof tls.TLSSocket && !socket.authorized
            ? certificateErrorCode(socket)
            : null;
        resolve({
          url: url.href,
          statusCode: response.statusCode ?? 0,
          headers: joinHeaders(response.headers),
          certificateProblem: code ? { host, code } : null,
          redirects: 0,
          body: null,
          message: response,
        });
      },
    );
    request.on('error', reject);
    // A protocol upgrade closes the request with neither response nor error
    request.on('close', () => reject(new Error('closed without a response')));
    request.end();
  });
}

/** Never rejects: whatever arrived before a problem is returned. */
function readBody(
  message: http.IncomingMessage,
  maxBytes: number,
  signal: AbortSignal,
): Promise<ResponseBody> {
  return new Promise((resolve) => {
    const decoder = createDecoder(message.headers['content-encoding']);
    const chunks: Buffer[] = [];
    let size = 0;

    const finish = (truncated: boolean) => {
      signal.removeEventListener('abort', onProblem);
      message.destroy();
      decoder?.destroy();
      resolve({
        bytes: Buffer.concat(chunks).subarray(0, maxBytes),
        truncated,
      });
    };
    const onProblem = () => finish(true);
    if (!decoder || signal.aborted) return onProblem();

    signal.addEventListener('abort', onProblem);
    message.on('error', onProblem);
    message.on('close', () => {
      if (!message.complete) onProblem();
    });
    decoder.on('error', onProblem);
    decoder.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
      size += chunk.length;
      if (size > maxBytes) onProblem();
    });
    decoder.on('end', () => finish(false));
    message.pipe(decoder);
  });
}

/** Undefined for encodings that were not asked for. */
function createDecoder(encoding = 'identity'): Transform | undefined {
  switch (encoding.trim().toLowerCase()) {
    case '':
    case 'identity':
      return new PassThrough();
    case 'gzip':
    case 'x-gzip':
      return zlib.createGunzip();
    case 'br':
      return zlib.createBrotliDecompress();
  }
}

function handshake(
  { host, port, servername, lookup }: Target,
  version: tls.SecureVersion,
  signal: AbortSignal,
): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = tls.connect({
      host,
      port,
      servername,
      lookup,
      minVersion: version,
      maxVersion: version,
      // OpenSSL only offers obsolete versions at security level 0
      ciphers: 'ALL:@SECLEVEL=0',
      rejectUnauthorized: false,
      ...ADDRESS_SELECTION,
    });
    const finish = (accepted: boolean) => {
      signal.removeEventListener('abort', onAbort);
      socket.destroy();
      resolve(accepted);
    };
    const onAbort = () => finish(false);
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort);
    socket.once('secureConnect', () => finish(true));
    socket.on('error', () => finish(false));
    socket.once('close', () => finish(false));
  });
}

function redirectTarget(
  response: Pick<SafeResponse, 'statusCode' | 'headers'>,
  from: URL,
): URL | null {
  const { location } = response.headers;
  if (!REDIRECT_CODES.has(response.statusCode) || !location) return null;
  if (!URL.canParse(location, from.href)) return null;
  const next = new URL(location, from.href);
  return /^https?:$/.test(next.protocol) ? next : null;
}

/** Typed as Error, but Node sets it to the code of the failure. */
function certificateErrorCode(socket: tls.TLSSocket): string {
  const error = socket.authorizationError as unknown;
  if (typeof error === 'string') return error;
  return (error as { code?: string } | null)?.code ?? 'UNKNOWN';
}

function joinHeaders(headers: http.IncomingHttpHeaders) {
  const joined: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined) joined[name] = [value].flat().join(', ');
  }
  return joined;
}

/** Stops waiting on abort, even if the promise cannot be cancelled. */
function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new Error('aborted'));
    signal.addEventListener('abort', onAbort, { once: true });
    // Always handled: an unhandled rejection would stop the whole worker
    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', onAbort));
    if (signal.aborted) onAbort();
  });
}
