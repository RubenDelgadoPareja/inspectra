import { Inject, Injectable, Logger } from '@nestjs/common';
import { AnalysisFailureReason } from '../../domain/analysis/analysis';
import { AnalysisRepository, SiteInspector } from '../../domain/ports/analysis';
import { ANALYSIS_REPOSITORY, SITE_INSPECTOR } from '../../domain/ports/tokens';
import { evaluateSecurity } from '../../domain/security/security-findings';
import { evaluateSeo } from '../../domain/seo/seo-findings';
import { SiteInspectionError } from '../../domain/shared/errors';

export const ANALYSIS_TIMEOUT_MS = 30_000;

@Injectable()
export class RunAnalysisUseCase {
  private readonly logger = new Logger(RunAnalysisUseCase.name);

  constructor(
    @Inject(ANALYSIS_REPOSITORY)
    private readonly analyses: AnalysisRepository,
    @Inject(SITE_INSPECTOR) private readonly inspector: SiteInspector,
  ) {}

  async execute(analysisId: string): Promise<void> {
    const target = await this.analyses.claim(analysisId, new Date());
    // Expired, deleted, or taken by another worker
    if (!target) return;

    const limit = AbortSignal.timeout(ANALYSIS_TIMEOUT_MS);
    try {
      const seen = await this.inspector.inspect(target.url, limit);
      // Checks cut short by the limit count as passed, so the result is partial
      if (limit.aborted) throw new SiteInspectionError('timeout');
      await this.analyses.complete(
        analysisId,
        {
          finalUrl: seen.finalUrl,
          statusCode: seen.statusCode,
          modules: seen.seo ? ['security', 'seo'] : ['security'],
          findings: [
            ...evaluateSecurity(seen),
            ...(seen.seo ? evaluateSeo(seen.seo) : []),
          ],
        },
        new Date(),
      );
    } catch (error) {
      await this.analyses.fail(
        analysisId,
        this.reasonFor(analysisId, error),
        new Date(),
      );
    }
  }

  private reasonFor(analysisId: string, error: unknown): AnalysisFailureReason {
    if (error instanceof SiteInspectionError) {
      const cause = error.cause instanceof Error ? error.cause.message : '';
      this.logger.log(`Analysis ${analysisId}: ${error.reason} ${cause}`);
      return error.reason;
    }
    this.logger.error(`Analysis ${analysisId} failed unexpectedly`, error);
    return 'internal_error';
  }
}
