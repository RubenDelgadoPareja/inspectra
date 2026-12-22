import { Logger } from '@nestjs/common';
import { sortFindings } from '../../domain/analysis/analysis';
import { SiteInspection } from '../../domain/ports/analysis';
import {
  AnalysisAlreadyActiveError,
  QueueUnavailableError,
  ResourceNotFoundError,
  SiteInspectionError,
} from '../../domain/shared/errors';
import { Website } from '../../domain/website/website';
import { Workspace } from '../../domain/workspace/workspace';
import {
  InMemoryAnalysisQueue,
  InMemoryAnalysisRepository,
  InMemoryWebsiteRepository,
  InMemoryWorkspaceRepository,
} from '../testing/test-doubles';
import {
  ExpireAnalysesUseCase,
  STALE_AFTER_MS,
} from './expire-analyses.use-case';
import { GetLatestAnalysisUseCase } from './get-latest-analysis.use-case';
import { GetWebsiteUseCase } from './get-website.use-case';
import { RunAnalysisUseCase } from './run-analysis.use-case';
import { StartAnalysisUseCase } from './start-analysis.use-case';

const inspection: SiteInspection = {
  finalUrl: 'https://example.com/',
  statusCode: 200,
  headers: {},
  insecureUrl: null,
  certificateProblem: null,
  obsoleteTlsVersions: [],
  seo: {
    requestedUrl: 'https://example.com',
    finalUrl: 'https://example.com/',
    statusCode: 200,
    headers: { 'content-type': 'application/pdf' },
    redirects: 0,
    page: null,
    robotsTxt: null,
    hasSitemap: null,
  },
};

async function makeSut() {
  const now = new Date();
  const workspaces = new InMemoryWorkspaceRepository();
  const websites = new InMemoryWebsiteRepository();
  await workspaces.save(new Workspace('w1', 'A', 'a', 'free', 'owner', now));
  await workspaces.save(new Workspace('w2', 'B', 'b', 'free', 'other', now));
  await websites.save(
    new Website('s1', 'https://example.com', null, 'w1', null, now),
  );
  const analyses = new InMemoryAnalysisRepository(websites);
  const queue = new InMemoryAnalysisQueue();
  const inspect = jest.fn().mockResolvedValue(inspection);
  return {
    websites,
    analyses,
    queue,
    inspect,
    start: new StartAnalysisUseCase(workspaces, websites, analyses, queue),
    latest: new GetLatestAnalysisUseCase(workspaces, websites, analyses),
    getWebsite: new GetWebsiteUseCase(workspaces, websites),
    run: new RunAnalysisUseCase(analyses, { inspect }),
    expire: new ExpireAnalysesUseCase(analyses),
  };
}

describe('starting an analysis', () => {
  it('stores it as pending and queues it', async () => {
    const { start, queue, latest } = await makeSut();
    const analysis = await start.execute('owner', 's1');
    expect(analysis.status).toBe('pending');
    expect(queue.queued).toEqual([analysis.id]);
    await expect(latest.execute('owner', 's1')).resolves.toEqual(analysis);
  });

  it('allows only one active analysis per website', async () => {
    const { start, run, queue } = await makeSut();
    const { id } = await start.execute('owner', 's1');
    await expect(start.execute('owner', 's1')).rejects.toThrow(
      AnalysisAlreadyActiveError,
    );
    expect(queue.queued).toHaveLength(1);

    await run.execute(id);
    await expect(start.execute('owner', 's1')).resolves.toBeDefined();
  });

  it('does not block the website when the queue is down', async () => {
    const { start, queue, analyses } = await makeSut();
    queue.available = false;
    await expect(start.execute('owner', 's1')).rejects.toThrow(
      QueueUnavailableError,
    );
    expect(analyses.analyses[0]).toMatchObject({
      status: 'failed',
      failureReason: 'queue_unavailable',
    });
    queue.available = true;
    await expect(start.execute('owner', 's1')).resolves.toBeDefined();
  });
});

describe('tenant isolation', () => {
  it.each(['other', 'stranger'])('hides websites from %s', async (userId) => {
    const { start, latest, getWebsite, analyses } = await makeSut();
    for (const useCase of [start, latest, getWebsite]) {
      await expect(useCase.execute(userId, 's1')).rejects.toThrow(
        ResourceNotFoundError,
      );
      await expect(useCase.execute('owner', 'missing')).rejects.toThrow(
        ResourceNotFoundError,
      );
    }
    expect(analyses.analyses).toHaveLength(0);
  });

  it('returns the website to its owner', async () => {
    const { getWebsite, latest } = await makeSut();
    await expect(getWebsite.execute('owner', 's1')).resolves.toMatchObject({
      url: 'https://example.com',
    });
    await expect(latest.execute('owner', 's1')).resolves.toBeNull();
  });
});

describe('running an analysis', () => {
  it('stores the findings', async () => {
    const { start, run, analyses, inspect } = await makeSut();
    const { id } = await start.execute('owner', 's1');
    await run.execute(id);
    expect(inspect).toHaveBeenCalledWith(
      'https://example.com',
      expect.any(AbortSignal),
    );
    expect(analyses.analyses[0]).toMatchObject({
      status: 'completed',
      finalUrl: 'https://example.com/',
      statusCode: 200,
      failureReason: null,
    });
    const [{ modules, findings }] = analyses.analyses;
    expect(modules).toEqual(['security', 'seo']);
    expect(findings.filter((f) => f.module === 'security')).toHaveLength(6);
    expect(findings.filter((f) => f.module === 'seo')).toHaveLength(1);
  });

  it('records that SEO was not covered when the page could not be read', async () => {
    const { start, run, analyses, inspect } = await makeSut();
    inspect.mockResolvedValue({ ...inspection, seo: null });
    await run.execute((await start.execute('owner', 's1')).id);
    expect(analyses.analyses[0].modules).toEqual(['security']);
  });

  it.each(['blocked_address', 'timeout', 'unreachable'] as const)(
    'records why it failed: %s',
    async (reason) => {
      const { start, run, analyses, inspect } = await makeSut();
      inspect.mockRejectedValue(new SiteInspectionError(reason));
      await run.execute((await start.execute('owner', 's1')).id);
      expect(analyses.analyses[0]).toMatchObject({
        status: 'failed',
        failureReason: reason,
      });
    },
  );

  it('does not store a result cut short by the time limit', async () => {
    const timeout = jest
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(AbortSignal.abort());
    const { start, run, analyses } = await makeSut();
    await run.execute((await start.execute('owner', 's1')).id);
    timeout.mockRestore();
    expect(analyses.analyses[0]).toMatchObject({
      status: 'failed',
      failureReason: 'timeout',
      findings: [],
    });
  });

  it('logs unexpected errors and hides them from the user', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { start, run, analyses, inspect } = await makeSut();
    inspect.mockRejectedValue(new Error('bug'));
    await run.execute((await start.execute('owner', 's1')).id);
    expect(analyses.analyses[0].failureReason).toBe('internal_error');
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('skips jobs that are no longer pending', async () => {
    const { start, run, analyses, inspect } = await makeSut();
    const { id } = await start.execute('owner', 's1');
    await analyses.fail(id, 'interrupted', new Date());
    await run.execute(id);
    await run.execute('unknown');
    expect(inspect).not.toHaveBeenCalled();
  });
});

describe('expiring analyses', () => {
  it('fails only those active for too long', async () => {
    const { start, expire, analyses } = await makeSut();
    const { id, createdAt } = await start.execute('owner', 's1');
    const after = (ms: number) => new Date(createdAt.getTime() + ms);

    await expect(expire.execute(after(STALE_AFTER_MS))).resolves.toBe(0);
    await analyses.claim(id, after(1_000));
    await expect(expire.execute(after(STALE_AFTER_MS + 500))).resolves.toBe(0);
    await expect(expire.execute(after(STALE_AFTER_MS + 1_001))).resolves.toBe(
      1,
    );
    expect(analyses.analyses[0].failureReason).toBe('interrupted');
  });
});

describe('sortFindings', () => {
  it('puts the most severe first', () => {
    const make = (key: string, severity: 'critical' | 'warning' | 'info') =>
      ({ key, severity }) as Parameters<typeof sortFindings>[0][number];
    expect(
      sortFindings([
        make('d', 'info'),
        make('c', 'warning'),
        make('b', 'critical'),
        make('a', 'critical'),
      ]).map((f) => f.key),
    ).toEqual(['a', 'b', 'c', 'd']);
  });
});
