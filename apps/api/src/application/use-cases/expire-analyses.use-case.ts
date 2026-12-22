import { Inject, Injectable } from '@nestjs/common';
import { AnalysisRepository } from '../../domain/ports/analysis';
import { ANALYSIS_REPOSITORY } from '../../domain/ports/tokens';

export const STALE_AFTER_MS = 5 * 60_000;

/**
 * Fails analyses whose worker disappeared. Otherwise they would stay active
 * forever and block new analyses of the same website.
 */
@Injectable()
export class ExpireAnalysesUseCase {
  constructor(
    @Inject(ANALYSIS_REPOSITORY)
    private readonly analyses: AnalysisRepository,
  ) {}

  execute(now = new Date()): Promise<number> {
    return this.analyses.failStale(
      new Date(now.getTime() - STALE_AFTER_MS),
      now,
    );
  }
}
