import { Parser } from 'htmlparser2';
import { Heading, PageContent } from '../../domain/seo/seo-findings';
import { ResponseBody } from './safe-client';

/**
 * Browsers stop nesting at a similar depth. The parser slows down with the
 * square of the depth, so a hostile page could otherwise block the worker.
 */
const MAX_DEPTH = 512;
const CHUNK_LENGTH = 16 * 1024;
const MAX_TEXT_LENGTH = 1_000;
const MAX_EXAMPLES = 3;
/** Their content is not part of the page as visitors see it. */
const IGNORED = new Set(['svg', 'template', 'noscript']);
const NOT_VISIBLE = new Set(['script', 'style', 'title', 'textarea']);

/** Reads what the SEO rules need. Scripts are never executed. */
export function parsePage(
  { bytes, truncated }: ResponseBody,
  contentType: string | undefined,
  pageUrl: string,
): PageContent {
  const html = decode(bytes, contentType);
  const canonicals: string[] = [];
  const robots: { name: string; content: string }[] = [];
  const headings: Heading[] = [];
  const openGraph = new Set<string>();
  const images = { count: 0, examples: [] as string[] };
  let title: string | null = null;
  let description: string | null = null;
  let base = pageUrl;
  let hasStructuredData = false;
  let hasScripts = false;
  let visibleTextLength = 0;

  let depth = 0;
  let ignoredDepth = 0;
  let hiddenDepth = 0;
  let titleText: string | null = null;
  let heading: { level: number; text: string } | null = null;

  const parser = new Parser({
    onopentag(name, attributes) {
      depth++;
      if (IGNORED.has(name)) ignoredDepth++;
      if (ignoredDepth > 0) return;
      if (NOT_VISIBLE.has(name)) hiddenDepth++;
      if ('itemscope' in attributes || 'typeof' in attributes) {
        hasStructuredData = true;
      }

      if (/^h[1-6]$/.test(name)) {
        heading = { level: Number(name[1]), text: '' };
        headings.push(heading);
      } else if (name === 'title') titleText ??= '';
      else if (name === 'base' && attributes.href) {
        if (URL.canParse(attributes.href, pageUrl)) {
          base = new URL(attributes.href, pageUrl).href;
        }
      } else if (name === 'meta') readMeta(attributes);
      else if (name === 'link') readLink(attributes);
      else if (name === 'img') readImage(attributes);
      else if (name === 'script') {
        const type = attributes.type?.trim().toLowerCase();
        if (type === 'application/ld+json') hasStructuredData = true;
        else hasScripts = true;
      }
    },
    ontext(text) {
      if (ignoredDepth > 0) return;
      if (titleText !== null && title === null) titleText += text;
      if (hiddenDepth > 0) return;
      visibleTextLength += text.trim().length;
      addToHeading(text);
    },
    onclosetag(name) {
      depth--;
      if (IGNORED.has(name)) ignoredDepth--;
      else if (ignoredDepth === 0) {
        if (NOT_VISIBLE.has(name)) hiddenDepth--;
        if (name === 'title' && titleText !== null) title ??= tidy(titleText);
        if (/^h[1-6]$/.test(name)) heading = null;
      }
    },
  });

  let position = 0;
  while (position < html.length && depth <= MAX_DEPTH) {
    parser.write(html.slice(position, position + CHUNK_LENGTH));
    position += CHUNK_LENGTH;
  }
  const complete = !truncated && position >= html.length;
  // Closing what is still open would take a half-read title as the whole one
  if (complete) parser.end();

  return {
    title,
    description,
    robots,
    canonicals,
    headings: headings.map(({ level, text }) => ({ level, text: tidy(text) })),
    imagesWithoutAlt: images,
    openGraph: [...openGraph],
    hasStructuredData,
    hasScripts,
    visibleTextLength,
    truncated: !complete,
  };

  function readMeta(attributes: Record<string, string>) {
    const content = tidy(attributes.content ?? '');
    const name = attributes.name?.trim().toLowerCase();
    // Some sites use name instead of property, and social networks accept it
    const property = (attributes.property ?? name)?.trim().toLowerCase();
    if (!content) return;
    if (name === 'description') description ??= content;
    if (name === 'robots' || name === 'googlebot') {
      robots.push({ name, content });
    }
    if (property?.startsWith('og:')) openGraph.add(property);
  }

  function readLink({ rel, href }: Record<string, string>) {
    if (!href || !rel?.toLowerCase().split(/\s+/).includes('canonical')) return;
    const url = href.trim();
    canonicals.push(URL.canParse(url, base) ? new URL(url, base).href : url);
  }

  function readImage(attributes: Record<string, string>) {
    if (attributes.alt !== undefined)
      return addToHeading(` ${attributes.alt} `);
    const { role } = attributes;
    const labelled =
      attributes['aria-label'] ?? attributes['aria-labelledby'] ?? '';
    const decorative =
      role === 'presentation' ||
      role === 'none' ||
      attributes['aria-hidden'] === 'true';
    if (labelled || decorative) return;
    images.count++;
    if (images.examples.length < MAX_EXAMPLES) {
      const source = attributes.src ?? attributes['data-src'] ?? '';
      images.examples.push(source.slice(0, 100) || '(no src)');
    }
  }

  function addToHeading(text: string) {
    if (heading && heading.text.length < MAX_TEXT_LENGTH) {
      heading.text += text;
    }
  }
}

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Uses the charset of the header, then the one in the page, then UTF-8. */
export function decode(bytes: Buffer, contentType = ''): string {
  const declared = /charset\s*=\s*["']?([\w-]+)/i;
  const label =
    declared.exec(contentType)?.[1] ??
    declared.exec(bytes.toString('latin1', 0, 1_024))?.[1] ??
    'utf-8';
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}
