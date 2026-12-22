import { Inject, Injectable } from '@nestjs/common';
import {
  ANALYSIS_REPOSITORY,
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { Analysis } from '../../domain/analysis/analysis';
import { AnalysisRepository } from '../../domain/ports/analysis';
import { findOwnedWebsite } from './find-owned-website';

@Injectable()
export class GetLatestAnalysisUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
    @Inject(ANALYSIS_REPOSITORY)
    private readonly analyses: AnalysisRepository,
  ) {}

  async execute(userId: string, websiteId: string): Promise<Analysis | null> {
    await findOwnedWebsite(this.workspaces, this.websites, userId, websiteId);
    return this.analyses.findLatest(websiteId);
  }
}
