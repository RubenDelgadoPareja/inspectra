import { Finding } from '../analysis/analysis';
import { createReport } from '../analysis/catalogue';
import { parseDirectives } from './robots-directives';
import { findBlockingRule } from './robots-txt';
import { SEO_CATALOGUE } from './seo-catalogue';

export interface Heading {
  readonly level: number;
  readonly text: string;
}

/** What the HTML says, without judging it. */
export interface PageContent {
  readonly title: string | null;
  readonly description: string | null;
  /** The robots and googlebot meta tags */
  readonly robots: readonly { name: string; content: string }[];
  /** Absolute when they can be resolved */
  readonly canonicals: readonly string[];
  readonly headings: readonly Heading[];
  readonly imagesWithoutAlt: { count: number; examples: readonly string[] };
  /** Properties with a value, such as og:title */
  readonly openGraph: readonly string[];
  readonly hasStructuredData: boolean;
  readonly hasScripts: boolean;
  readonly visibleTextLength: number;
  /** Part of the page was not read, so nothing can be called missing */
  readonly truncated: boolean;
}

export type RobotsTxt =
  | { status: 'found'; content: string }
  | { status: 'missing' }
  | { status: 'error'; statusCode: number };

export interface SeoObservations {
  readonly requestedUrl: string;
  readonly finalUrl: string;
  readonly statusCode: number;
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly redirects: number;
  /** Null when the response is not HTML */
  readonly page: PageContent | null;
  /** Null when it could not be found out */
  readonly robotsTxt: RobotsTxt | null;
  readonly hasSitemap: boolean | null;
}

const TITLE_LENGTH = [30, 60] as const;
const DESCRIPTION_LENGTH = [70, 160] as const;
const OPEN_GRAPH = ['og:title', 'og:description', 'og:image'];
const MIN_VISIBLE_TEXT = 100;
/** Often sent only to unknown bots, so search engines may well get in */
const ACCESS_DENIED = [401, 403, 429];

export function evaluateSeo(seen: SeoObservations): Finding[] {
  const { findings, report } = createReport('seo', SEO_CATALOGUE);
  const { page, finalUrl, headers } = seen;

  if (ACCESS_DENIED.includes(seen.statusCode)) {
    report('access-denied', `Status ${seen.statusCode} at ${finalUrl}`);
    return findings;
  }
  if (seen.statusCode < 200 || seen.statusCode > 299) {
    report('error-status', `Status ${seen.statusCode} at ${finalUrl}`);
    return findings;
  }
  if (!page) {
    report('not-html', `Content-Type: ${headers['content-type'] ?? 'none'}`);
    return findings;
  }

  const reportMissing: typeof report = (key, evidence) => {
    if (!page.truncated) report(key, evidence);
  };

  checkDirectives();
  checkCrawling();
  checkCanonical();
  checkText();
  if (dependsOnScripts(page)) report('client-rendered');
  else checkBody();
  checkSharing();
  return findings;

  function checkDirectives() {
    const sources = page!.robots.map(({ name, content }) => ({
      content,
      evidence: `<meta name="${name}" content="${content}">`,
    }));
    const header = headers['x-robots-tag'];
    if (header) {
      sources.push({ content: header, evidence: `X-Robots-Tag: ${header}` });
    }
    for (const key of ['noindex', 'nofollow'] as const) {
      const source = sources.find((s) => parseDirectives(s.content)[key]);
      if (source) report(key, source.evidence);
    }
  }

  function checkCrawling() {
    const { robotsTxt } = seen;
    if (robotsTxt?.status === 'missing') report('missing-robots-txt');
    if (robotsTxt?.status === 'error') {
      report('robots-txt-error', `Status ${robotsTxt.statusCode}`);
    }
    if (robotsTxt?.status === 'found') {
      const rule = findBlockingRule(robotsTxt.content, finalUrl);
      if (rule) report('blocked-by-robots-txt', rule);
    }
    if (seen.hasSitemap === false) report('missing-sitemap');
    if (seen.redirects >= 2) {
      report(
        'redirect-chain',
        `${seen.redirects} redirects from ${seen.requestedUrl} to ${finalUrl}`,
      );
    }
  }

  function checkCanonical() {
    const urls = [
      ...new Set(
        [...page!.canonicals, ...headerCanonicals(headers.link, finalUrl)].map(
          withoutFragment,
        ),
      ),
    ];
    if (urls.length === 0) reportMissing('missing-canonical');
    else if (urls.length > 1) report('conflicting-canonicals', urls.join(', '));
    else if (urls[0] !== withoutFragment(finalUrl)) {
      report('canonical-elsewhere', `${urls[0]} instead of ${finalUrl}`);
    }
  }

  function checkText() {
    const { title, description } = page!;
    if (!title) reportMissing('missing-title');
    else if (!fits(title, TITLE_LENGTH)) {
      report('title-length', measured(title));
    }
    if (!description) reportMissing('missing-description');
    else if (!fits(description, DESCRIPTION_LENGTH)) {
      report('description-length', measured(description));
    }
  }

  function checkBody() {
    const { headings, imagesWithoutAlt: images } = page!;
    const main = headings.filter((h) => h.level === 1);
    if (!main.some((h) => h.text)) reportMissing('missing-h1');
    else if (main.length > 1) {
      report('multiple-h1', main.map((h) => h.text || '(empty)').join(' · '));
    }
    const skipped = headings.findIndex(
      (h, i) => i > 0 && h.level > headings[i - 1].level + 1,
    );
    if (skipped > 0) {
      const [from, to] = headings.slice(skipped - 1, skipped + 1);
      report(
        'skipped-heading-level',
        `From H${from.level} "${from.text}" to H${to.level} "${to.text}"`,
      );
    }
    if (images.count > 0) {
      const count = images.count === 1 ? '1 image' : `${images.count} images`;
      report(
        'images-without-alt',
        `${count}, such as ${images.examples.join(', ')}`,
      );
    }
  }

  function checkSharing() {
    const missing = OPEN_GRAPH.filter((p) => !page!.openGraph.includes(p));
    if (missing.length > 0) {
      reportMissing('missing-open-graph', `Missing: ${missing.join(', ')}`);
    }
    if (!page!.hasStructuredData) reportMissing('missing-structured-data');
  }
}

function dependsOnScripts(page: PageContent): boolean {
  return (
    page.hasScripts &&
    !page.truncated &&
    page.visibleTextLength < MIN_VISIBLE_TEXT
  );
}

function fits(text: string, [min, max]: readonly [number, number]): boolean {
  const { length } = [...text];
  return length >= min && length <= max;
}

function measured(text: string): string {
  return `${[...text].length} characters: ${text}`;
}

/** From headers such as: Link: <https://a.com/>; rel="canonical" */
function headerCanonicals(link: string | undefined, base: string): string[] {
  return (link ?? '')
    .split(',')
    .filter((part) => /;\s*rel="?canonical"?\s*(;|$)/i.test(part))
    .map((part) => part.slice(part.indexOf('<') + 1, part.indexOf('>')))
    .filter((url) => URL.canParse(url, base))
    .map((url) => new URL(url, base).href);
}

function withoutFragment(url: string): string {
  return url.split('#', 1)[0];
}
