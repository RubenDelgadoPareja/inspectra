import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { AddressInfo, createServer, Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { SafeClient, SafeClientOptions } from './safe-client';

const LOCAL = '127.0.0.1';
const never = new AbortController().signal;

const servers: Server[] = [];
const listen = async (server: Server): Promise<number> => {
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, LOCAL, done));
  return (server.address() as AddressInfo).port;
};
const serve = (handler: http.RequestListener) =>
  listen(http.createServer(handler));

/** Resolves every name to the local server, and only allows that address. */
const localClient = (port: number, options: Partial<SafeClientOptions> = {}) =>
  new SafeClient({
    resolve: () => Promise.resolve([{ address: LOCAL, family: 4 }]),
    isAllowedAddress: (address) => address === LOCAL,
    allowedPorts: [port],
    connectionTimeoutMs: 2_000,
    ...options,
  });

let certificate: { key: Buffer; cert: Buffer };

beforeAll(() => {
  const dir = mkdtempSync(join(tmpdir(), 'inspectra-cert-'));
  const [key, cert] = [join(dir, 'key.pem'), join(dir, 'cert.pem')];
  execFileSync(
    'openssl',
    `req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=site.test -keyout ${key} -out ${cert}`.split(
      ' ',
    ),
    { stdio: 'ignore' },
  );
  certificate = { key: readFileSync(key), cert: readFileSync(cert) };
  rmSync(dir, { recursive: true });
});

afterEach(() => {
  for (const server of servers.splice(0)) {
    if (server instanceof http.Server || server instanceof https.Server) {
      server.closeAllConnections();
    }
    server.close();
  }
});

describe('SafeClient.get', () => {
  it('returns status and headers, and sends no credentials', async () => {
    let received: http.IncomingHttpHeaders = {};
    const port = await serve((req, res) => {
      received = req.headers;
      res.writeHead(404, { 'X-Frame-Options': 'DENY' }).end('body');
    });

    await expect(
      localClient(port).get(`http://site.test:${port}/a?b=1`, never),
    ).resolves.toEqual({
      url: `http://site.test:${port}/a?b=1`,
      statusCode: 404,
      headers: expect.objectContaining({ 'x-frame-options': 'DENY' }) as object,
      certificateProblem: null,
      redirects: 0,
      body: null,
    });
    expect(received).toEqual({
      host: `site.test:${port}`,
      'user-agent': 'InspectraBot/1.0',
      accept: 'text/html,*/*;q=0.8',
      connection: 'close',
    });
  });

  it('follows relative and absolute redirects', async () => {
    const port = await serve((req, res) => {
      if (req.url === '/') res.writeHead(302, { Location: '/two' }).end();
      else if (req.url === '/two') {
        res.writeHead(301, { Location: `http://other.test:${port}/end` }).end();
      } else res.end();
    });
    const response = await localClient(port).get(
      `http://site.test:${port}/`,
      never,
    );
    expect(response.url).toBe(`http://other.test:${port}/end`);
    expect(response.redirects).toBe(2);
  });

  it('gives up after 5 redirects', async () => {
    let requests = 0;
    const port = await serve((_req, res) => {
      requests++;
      res.writeHead(302, { Location: '/' }).end();
    });
    await expect(
      localClient(port).get(`http://site.test:${port}/`, never),
    ).rejects.toMatchObject({ reason: 'too_many_redirects' });
    expect(requests).toBe(6);
  });

  it('refuses private addresses with the default policy, without connecting', async () => {
    let connections = 0;
    const port = await listen(createServer(() => connections++));
    const client = new SafeClient({
      allowedPorts: [port],
      resolve: () => Promise.resolve([{ address: LOCAL, family: 4 }]),
    });
    for (const host of ['rebind.test', '127.0.0.1', '[::1]', '2130706433']) {
      await expect(
        client.get(`http://${host}:${port}/`, never),
      ).rejects.toMatchObject({ reason: 'blocked_address' });
      await expect(
        client.acceptsTlsVersion(`https://${host}:${port}/`, 'TLSv1', never),
      ).resolves.toBe(false);
    }
    expect(connections).toBe(0);
  });

  it('refuses a host when only one of its addresses is private', async () => {
    const client = new SafeClient({
      resolve: () =>
        Promise.resolve([
          { address: '1.1.1.1', family: 4 },
          { address: '10.0.0.1', family: 4 },
        ]),
    });
    await expect(client.get('http://mixed.test/', never)).rejects.toMatchObject(
      { reason: 'blocked_address' },
    );
  });

  it.each(['http://internal.test', 'http://127.0.0.2', 'http://[::1]'])(
    'does not follow a redirect to %s',
    async (destination) => {
      const paths: (string | undefined)[] = [];
      const port = await serve((req, res) => {
        paths.push(req.url);
        res.writeHead(302, { Location: `${destination}:${port}/secret` }).end();
      });
      const client = localClient(port, {
        resolve: (hostname) =>
          Promise.resolve([
            {
              address: hostname === 'internal.test' ? '10.0.0.1' : LOCAL,
              family: 4,
            },
          ]),
      });
      await expect(
        client.get(`http://site.test:${port}/`, never),
      ).rejects.toMatchObject({ reason: 'blocked_address' });
      expect(paths).toEqual(['/']);
    },
  );

  it('connects to the checked address even if DNS changes', async () => {
    const port = await serve((_req, res) => res.end());
    const resolve = jest
      .fn()
      .mockResolvedValueOnce([{ address: LOCAL, family: 4 }])
      .mockResolvedValue([{ address: '10.0.0.1', family: 4 }]);
    await expect(
      localClient(port, { resolve }).get(`http://site.test:${port}/`, never),
    ).resolves.toMatchObject({ statusCode: 200 });
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('refuses other ports, also in redirects', async () => {
    const client = new SafeClient();
    await expect(
      client.get('http://example.com:8080/', never),
    ).rejects.toMatchObject({ reason: 'unsupported_port' });

    await expect(
      client.get('https://example.com:0/', never),
    ).rejects.toMatchObject({ reason: 'unsupported_port' });

    const port = await serve((_req, res) =>
      res.writeHead(302, { Location: 'http://site.test:22/' }).end(),
    );
    await expect(
      localClient(port).get(`http://site.test:${port}/`, never),
    ).rejects.toMatchObject({ reason: 'unsupported_port' });
  });

  it('times out on silent servers and on slow DNS', async () => {
    const port = await listen(createServer(() => {}));
    const url = `http://site.test:${port}/`;
    const connectionTimeoutMs = 100;
    await expect(
      localClient(port, { connectionTimeoutMs }).get(url, never),
    ).rejects.toMatchObject({ reason: 'timeout' });
    await expect(
      localClient(port, {
        connectionTimeoutMs,
        resolve: () => new Promise(() => {}),
      }).get(url, never),
    ).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('fails when the server answers with a protocol upgrade', async () => {
    const port = await listen(
      createServer((socket) => {
        socket.on('error', () => {});
        socket.once('data', () =>
          socket.write(
            'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: x\r\n\r\n',
          ),
        );
      }),
    );
    await expect(
      localClient(port).get(`http://site.test:${port}/`, never),
    ).rejects.toMatchObject({ reason: 'unreachable' });
  });

  it('leaves no unhandled rejection when it is already aborted', async () => {
    const port = await serve((_req, res) => res.end());
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);
    await expect(
      localClient(port).get(`http://site.test:${port}/`, AbortSignal.abort()),
    ).rejects.toMatchObject({ reason: 'timeout' });
    await new Promise((done) => setTimeout(done, 50));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('stops when the analysis is aborted', async () => {
    const port = await listen(createServer(() => {}));
    await expect(
      localClient(port).get(
        `http://site.test:${port}/`,
        AbortSignal.timeout(50),
      ),
    ).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('reports unknown hosts, closed ports and oversized headers', async () => {
    const port = await serve((_req, res) =>
      res.writeHead(200, { 'X-Big': 'x'.repeat(100_000) }).end(),
    );
    const url = `http://site.test:${port}/`;
    const unreachable = { reason: 'unreachable' };
    await expect(localClient(port).get(url, never)).rejects.toMatchObject(
      unreachable,
    );
    await expect(
      localClient(port, {
        resolve: () => Promise.reject(new Error('ENOTFOUND')),
      }).get(url, never),
    ).rejects.toMatchObject(unreachable);

    const closed = await listen(createServer());
    servers.pop()?.close();
    await expect(
      localClient(closed).get(`http://site.test:${closed}/`, never),
    ).rejects.toMatchObject(unreachable);
  });

  it('does not wait for the body', async () => {
    const port = await serve((_req, res) => {
      res.writeHead(200);
      res.write('never ends');
    });
    await expect(
      localClient(port).get(`http://site.test:${port}/`, never),
    ).resolves.toMatchObject({ statusCode: 200 });
  });
});

describe('SafeClient bodies', () => {
  const read = async (
    handler: http.RequestListener,
    maxBytes = 1_000,
    options: Partial<SafeClientOptions> = {},
  ) => {
    const port = await serve(handler);
    const { body } = await localClient(port, options).get(
      `http://site.test:${port}/`,
      never,
      maxBytes,
    );
    return { text: body?.bytes.toString(), truncated: body?.truncated };
  };
  const encoded =
    (encoding: string, body: Buffer): http.RequestListener =>
    (_req, res) =>
      res.writeHead(200, { 'Content-Encoding': encoding }).end(body);

  it.each([
    ['identity', Buffer.from('hello')],
    ['gzip', gzipSync('hello')],
    ['br', brotliCompressSync('hello')],
  ])('reads %s', async (encoding, body) => {
    await expect(read(encoded(encoding, body))).resolves.toEqual({
      text: 'hello',
      truncated: false,
    });
  });

  it('reads the final body, not those of the redirects', async () => {
    await expect(
      read((req, res) => {
        if (req.url === '/') res.writeHead(302, { Location: '/b' }).end('no');
        else res.end('yes');
      }),
    ).resolves.toEqual({ text: 'yes', truncated: false });
  });

  it('accepts a body of exactly the limit and cuts longer ones', async () => {
    const send =
      (length: number): http.RequestListener =>
      (_req, res) =>
        res.end('x'.repeat(length));
    await expect(read(send(1_000))).resolves.toMatchObject({
      truncated: false,
    });
    const { text, truncated } = await read(send(1_001));
    expect([text?.length, truncated]).toEqual([1_000, true]);
  });

  it('stops a compression bomb at the limit', async () => {
    const bomb = gzipSync(Buffer.alloc(200 * 1024 * 1024));
    const before = process.memoryUsage().rss;
    const { text, truncated } = await read(encoded('gzip', bomb));
    expect([text?.length, truncated]).toEqual([1_000, true]);
    expect(process.memoryUsage().rss - before).toBeLessThan(100 * 1024 * 1024);
  });

  it('keeps what arrived when the body is slow, cut or damaged', async () => {
    await expect(
      read((_req, res) => void res.writeHead(200).write('slow'), 1_000, {
        connectionTimeoutMs: 200,
      }),
    ).resolves.toEqual({ text: 'slow', truncated: true });
    await expect(
      read((_req, res) => {
        res.writeHead(200).write('cut', () => res.destroy());
      }),
    ).resolves.toMatchObject({ truncated: true });
    for (const encoding of ['gzip', 'unknown']) {
      await expect(
        read(encoded(encoding, Buffer.from('not compressed'))),
      ).resolves.toEqual({ text: '', truncated: true });
    }
  });
});

describe('SafeClient over TLS', () => {
  const serveTls = (options: https.ServerOptions = {}) => {
    const server = https.createServer(
      { ...certificate, ...options },
      (_req, res) => res.end(),
    );
    server.on('tlsClientError', () => {});
    return listen(server);
  };

  it('reads the response and reports an untrusted certificate', async () => {
    const port = await serveTls();
    await expect(
      localClient(port).get(`https://site.test:${port}/`, never),
    ).resolves.toMatchObject({
      statusCode: 200,
      certificateProblem: {
        host: 'site.test',
        code: 'DEPTH_ZERO_SELF_SIGNED_CERT',
      },
    });
  });

  it('detects which obsolete versions are accepted', async () => {
    const old = await serveTls({
      minVersion: 'TLSv1',
      ciphers: 'ALL:@SECLEVEL=0',
    });
    const modern = await serveTls({ minVersion: 'TLSv1.2' });
    const probe = (port: number, version: 'TLSv1' | 'TLSv1.1') =>
      localClient(port).acceptsTlsVersion(
        `https://site.test:${port}/`,
        version,
        never,
      );
    await expect(probe(old, 'TLSv1')).resolves.toBe(true);
    await expect(probe(old, 'TLSv1.1')).resolves.toBe(true);
    await expect(probe(modern, 'TLSv1')).resolves.toBe(false);
    await expect(probe(modern, 'TLSv1.1')).resolves.toBe(false);
  });

  it('treats a silent server as inconclusive', async () => {
    const port = await listen(createServer(() => {}));
    await expect(
      localClient(port, { connectionTimeoutMs: 100 }).acceptsTlsVersion(
        `https://site.test:${port}/`,
        'TLSv1',
        never,
      ),
    ).resolves.toBe(false);
  });
});
