const MAX_SLUG_LENGTH = 50;
const FALLBACK_SLUG = 'workspace';

/**
 * Generates a URL-safe slug from a workspace name.
 * Strips diacritics, collapses non-alphanumeric runs into single dashes,
 * and falls back to a constant when nothing usable remains.
 * Uniqueness is NOT handled here — callers append a collision suffix.
 */
export function slugify(input: string): string {
  const base = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, '');

  return base.length > 0 ? base : FALLBACK_SLUG;
}

/**
 * Short random suffix appended to a slug on collision.
 */
export function collisionSuffix(length = 4): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  for (let i = 0; i < length; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return suffix;
}
