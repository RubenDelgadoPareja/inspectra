interface Rule {
  allow: boolean;
  path: string;
}

/** Longer URLs are treated as allowed, to bound the work per rule. */
const MAX_PATH_LENGTH = 2_048;

/**
 * The rule that stops Googlebot from fetching the URL, or null (RFC 9309).
 * The file is written by the analyzed site, so its patterns are matched
 * without building regular expressions from them.
 */
export function findBlockingRule(content: string, url: string): string | null {
  const { pathname, search } = new URL(url);
  const path = normalize(pathname + search);
  if (path.length > MAX_PATH_LENGTH) return null;

  let winner: Rule | null = null;
  for (const rule of googlebotRules(content)) {
    const longer = rule.path.length - (winner?.path.length ?? 0);
    const wins = longer > 0 || (longer === 0 && rule.allow);
    if (wins && matches(rule.path, path)) winner = rule;
  }
  return winner && !winner.allow ? `Disallow: ${winner.path}` : null;
}

export function declaredSitemaps(content: string): string[] {
  return parseLines(content)
    .filter(([field, value]) => field === 'sitemap' && value)
    .map(([, value]) => value);
}

/** Whether it has any robots.txt line, unlike a web page sent in its place. */
export function looksLikeRobotsTxt(content: string): boolean {
  const known = ['user-agent', 'allow', 'disallow', 'sitemap'];
  return parseLines(content).some(([field]) => known.includes(field));
}

function googlebotRules(content: string): Rule[] {
  const rules: Record<string, Rule[]> = { googlebot: [], '*': [] };
  let named = false;
  let agents = new Set<string>();
  let readingAgents = false;

  for (const [field, value] of parseLines(content)) {
    if (field === 'user-agent') {
      if (!readingAgents) agents = new Set();
      readingAgents = true;
      const agent = value === '*' ? '*' : productToken(value);
      agents.add(agent);
      if (agent === 'googlebot') named = true;
    } else if (field === 'allow' || field === 'disallow') {
      readingAgents = false;
      if (!value) continue;
      const rule = { allow: field === 'allow', path: normalize(value) };
      if (agents.has('googlebot')) rules.googlebot.push(rule);
      if (agents.has('*')) rules['*'].push(rule);
    }
  }
  return named ? rules.googlebot : rules['*'];
}

function parseLines(content: string): [field: string, value: string][] {
  return content
    .replace(/^\ufeff/, '')
    .split(/[\r\n]+/)
    .map((line) => line.split('#', 1)[0])
    .filter((line) => line.includes(':'))
    .map((line) => {
      const colon = line.indexOf(':');
      return [
        line.slice(0, colon).trim().toLowerCase(),
        line.slice(colon + 1).trim(),
      ];
    });
}

/** "Googlebot/2.1" and "googlebot" name the same crawler. */
function productToken(agent: string): string {
  return /^[a-z_-]*/i.exec(agent)![0].toLowerCase();
}

/** Makes "/café" and "/caf%c3%a9" comparable. */
function normalize(path: string): string {
  return path
    .replace(/[^\u0020-\u007e]+/g, encodeURIComponent)
    .replace(/%[0-9a-f]{2}/gi, (code) => code.toUpperCase());
}

/** Supports "*" for any text and a final "$" for the end of the path. */
function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$');
  const parts = (anchored ? pattern.slice(0, -1) : pattern).split('*');
  const [first] = parts;
  if (!path.startsWith(first)) return false;
  if (parts.length === 1) return !anchored || path === first;

  let position = first.length;
  const last = anchored ? parts.pop()! : '';
  for (const part of parts.slice(1)) {
    const found = path.indexOf(part, position);
    if (found < 0) return false;
    position = found + part.length;
  }
  return path.length - last.length >= position && path.endsWith(last);
}
