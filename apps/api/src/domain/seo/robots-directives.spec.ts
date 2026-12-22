import { parseDirectives } from './robots-directives';

it.each([
  ['index, follow', false, false],
  ['NOINDEX', true, false],
  ['noindex, nofollow', true, true],
  ['none', true, true],
  ['noindex nofollow', true, true],
  ['max-snippet:-1, noindex', true, false],
  ['googlebot: noindex', true, false],
  ['otherbot: noindex, nofollow', false, false],
  ['otherbot: noindex, googlebot: nofollow', false, true],
  ['unavailable_after: 25 Jun 2030 15:00:00 PST', false, false],
  ['noindexing', false, false],
])('%s', (value, noindex, nofollow) => {
  expect(parseDirectives(value)).toEqual({ noindex, nofollow });
});
