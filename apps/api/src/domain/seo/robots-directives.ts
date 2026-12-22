/** Directives with a value, whose colon does not introduce a crawler name. */
const WITH_VALUE = new Set([
  'max-snippet',
  'max-image-preview',
  'max-video-preview',
  'unavailable_after',
]);

export interface RobotsDirectives {
  noindex: boolean;
  nofollow: boolean;
}

/**
 * Reads the content of a robots meta tag or an X-Robots-Tag header. The header
 * can address one crawler ("otherbot: noindex"); only those for every crawler
 * or for Googlebot count.
 */
export function parseDirectives(value: string): RobotsDirectives {
  const found = new Set<string>();
  let applies = true;

  for (const token of value.toLowerCase().split(',')) {
    let directive = token.trim();
    const colon = directive.indexOf(':');
    const name = directive.slice(0, Math.max(colon, 0)).trim();
    if (name && !WITH_VALUE.has(name)) {
      applies = name === 'googlebot';
      directive = directive.slice(colon + 1).trim();
    }
    if (applies) for (const word of directive.split(/\s+/)) found.add(word);
  }

  const none = found.has('none');
  return {
    noindex: none || found.has('noindex'),
    nofollow: none || found.has('nofollow'),
  };
}
