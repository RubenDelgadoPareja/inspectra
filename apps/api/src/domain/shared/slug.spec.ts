import { collisionSuffix, slugify } from './slug';

describe('slugify', () => {
  it.each([
    ['My Agency Workspace', 'my-agency-workspace'],
    ['  Café & Bars  ', 'cafe-bars'],
    ['Acción--Ñandú!!', 'accion-nandu'],
    ['---', 'workspace'],
    ['', 'workspace'],
  ])('slugifies %s to %s', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it('truncates to 50 characters without a trailing dash', () => {
    const slug = slugify(`a-${'b'.repeat(80)}`);
    expect(slug.length).toBeLessThanOrEqual(50);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('collisionSuffix', () => {
  it('returns 4 lowercase alphanumeric characters', () => {
    expect(collisionSuffix()).toMatch(/^[a-z0-9]{4}$/);
  });
});
