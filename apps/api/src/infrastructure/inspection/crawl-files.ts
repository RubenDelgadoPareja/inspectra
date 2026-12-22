import { RobotsTxt } from '../../domain/seo/seo-findings';
import { looksLikeRobotsTxt } from '../../domain/seo/robots-txt';
import { decode } from './html-parser';
import { SafeClient, SafeResponse } from './safe-client';

/** The minimum that RFC 9309 asks crawlers to support */
const MAX_ROBOTS_BYTES = 500 * 1024;
/** Enough to recognize the root element */
const MAX_SITEMAP_BYTES = 64 * 1024;

/** Null when it could not be found out. */
export async function fetchRobotsTxt(
  client: SafeClient,
  origin: string,
  signal: AbortSignal,
): Promise<RobotsTxt | null> {
  const response = await tryGet(
    client,
    `${origin}/robots.txt`,
    signal,
    MAX_ROBOTS_BYTES,
  );
  if (!response || response.statusCode === 429) return null;
  const { statusCode, headers, body } = response;
  if (statusCode >= 500) return { status: 'error', statusCode };
  if (!isSuccess(response)) return { status: 'missing' };
  if (!body || (body.truncated && body.bytes.length < MAX_ROBOTS_BYTES)) {
    return null;
  }

  const content = decode(body.bytes, 'charset=utf-8');
  // Many sites answer any unknown address with their home page
  const isPage = headers['content-type']?.includes('html');
  return isPage && !looksLikeRobotsTxt(content)
    ? { status: 'missing' }
    : { status: 'found', content };
}

/** Null when it could not be found out. */
export async function hasValidSitemap(
  client: SafeClient,
  origin: string,
  declared: string | undefined,
  signal: AbortSignal,
): Promise<boolean | null> {
  const candidates = [`${origin}/sitemap.xml`];
  if (declared && URL.canParse(declared, origin)) {
    candidates.unshift(new URL(declared, origin).href);
  }

  let conclusive = true;
  for (const url of candidates) {
    const response = await tryGet(client, url, signal, MAX_SITEMAP_BYTES);
    if (
      !response ||
      response.statusCode === 429 ||
      response.statusCode >= 500
    ) {
      conclusive = false;
    } else if (isSuccess(response) && isSitemap(response)) return true;
  }
  return conclusive ? false : null;
}

/** XML, feed, plain text or gzipped: the formats that Google accepts. */
function isSitemap({ body }: SafeResponse): boolean {
  if (!body) return false;
  const isGzipFile = body.bytes[0] === 0x1f && body.bytes[1] === 0x8b;
  if (isGzipFile) return true;
  const content = decode(body.bytes, 'charset=utf-8').trimStart();
  return (
    /<([\w-]+:)?(urlset|sitemapindex|rss|feed)[\s>]/.test(content) ||
    /^https?:\/\/\S+\s*(\n|$)/.test(content)
  );
}

function isSuccess({ statusCode }: SafeResponse): boolean {
  return statusCode >= 200 && statusCode <= 299;
}

async function tryGet(
  client: SafeClient,
  url: string,
  signal: AbortSignal,
  maxBytes: number,
): Promise<SafeResponse | null> {
  try {
    return await client.get(url, signal, maxBytes);
  } catch {
    return null;
  }
}
