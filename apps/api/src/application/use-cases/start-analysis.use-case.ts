import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ANALYSIS_QUEUE,
  ANALYSIS_REPOSITORY,
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { Analysis } from '../../domain/analysis/analysis';
import { AnalysisQueue, AnalysisRepository } from '../../domain/ports/analysis';
import { findOwnedWebsite } from './find-owned-website';

@Injectable()
export class StartAnalysisUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
    @Inject(ANALYSIS_REPOSITORY)
    private readonly analyses: AnalysisRepository,
    @Inject(ANALYSIS_QUEUE) private readonly queue: AnalysisQueue,
  ) {}

  async execute(userId: string, websiteId: string): Promise<Analysis> {
    await findOwnedWebsite(this.workspaces, this.websites, userId, websiteId);

    const analysis = await this.analyses.createPending(
      randomUUID(),
      websiteId,
      new Date(),
    );
    try {
      await this.queue.enqueue(analysis.id);
    } catch (error) {
      await this.analyses.fail(analysis.id, 'queue_unavailable', new Date());
      throw error;
    }
    return analysis;
  }
}
