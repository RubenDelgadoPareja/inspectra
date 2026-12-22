import { Inject, Injectable } from '@nestjs/common';
import {
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { Website } from '../../domain/website/website';
import { findOwnedWebsite } from './find-owned-website';

@Injectable()
export class GetWebsiteUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
  ) {}

  execute(userId: string, websiteId: string): Promise<Website> {
    return findOwnedWebsite(this.workspaces, this.websites, userId, websiteId);
  }
}
