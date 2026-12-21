import { InvalidUrlError } from './errors';
import { Url } from './url.vo';

describe('Url', () => {
  describe('accepts and normalizes', () => {
    it.each([
      ['https://example.com', 'https://example.com'],
      ['HTTPS://Example.COM/', 'https://example.com'],
      ['example.com', 'https://example.com'],
      ['http://example.com', 'http://example.com'],
      ['https://www.example.com', 'https://www.example.com'],
      ['https://example.com/blog/', 'https://example.com/blog'],
      ['https://example.com/blog/?p=1', 'https://example.com/blog?p=1'],
      ['https://example.com/?a=1&b=2', 'https://example.com?a=1&b=2'],
      ['https://example.com/page#section', 'https://example.com/page'],
      ['  https://example.com  ', 'https://example.com'],
    ])('%s -> %s', (input, expected) => {
      expect(Url.create(input).value).toBe(expected);
    });
  });

  it('measures the length limit after normalization', () => {
    const url = Url.create(`https://example.com/#${'x'.repeat(3000)}`);
    expect(url.value).toBe('https://example.com');
  });

  describe('rejects', () => {
    it('an empty string', () => {
      expect(() => Url.create('')).toThrow(InvalidUrlError);
    });

    it('unparseable input', () => {
      expect(() => Url.create('not a url at all')).toThrow(InvalidUrlError);
    });

    it('non-http schemes', () => {
      const error = capture(() => Url.create('ftp://example.com'));
      expect(error.reasons).toContain(
        'Scheme must be http or https, got "ftp"',
      );
    });

    it('localhost', () => {
      const error = capture(() => Url.create('http://localhost:3000'));
      expect(error.reasons).toContain('Localhost URLs are not allowed');
    });

    it('localhost with a trailing dot', () => {
      const error = capture(() => Url.create('http://localhost.'));
      expect(error.reasons).toContain('Localhost URLs are not allowed');
    });

    it('subdomains of localhost', () => {
      const error = capture(() => Url.create('http://api.localhost'));
      expect(error.reasons).toContain('Localhost URLs are not allowed');
    });

    it('literal IPv4 addresses (private or not)', () => {
      const privateIp = capture(() => Url.create('http://192.168.0.1'));
      expect(privateIp.reasons).toContain(
        'Literal IP addresses are not allowed',
      );

      const publicIp = capture(() => Url.create('http://8.8.8.8'));
      expect(publicIp.reasons).toContain(
        'Literal IP addresses are not allowed',
      );
    });

    it('literal IPv6 addresses', () => {
      const error = capture(() => Url.create('http://[::1]'));
      expect(error.reasons).toContain('Literal IP addresses are not allowed');
    });

    it('embedded credentials', () => {
      const error = capture(() => Url.create('https://user:pass@example.com'));
      expect(error.reasons).toContain('URL must not contain credentials');
    });

    it('URLs longer than 2048 characters', () => {
      const longUrl = `https://example.com/${'a'.repeat(2100)}`;
      const error = capture(() => Url.create(longUrl));
      expect(error.reasons).toContain('URL exceeds 2048 characters');
    });
  });
});

function capture(action: () => Url): InvalidUrlError {
  try {
    action();
  } catch (error) {
    return error as InvalidUrlError;
  }
  throw new Error('expected Url.create to throw InvalidUrlError');
}
