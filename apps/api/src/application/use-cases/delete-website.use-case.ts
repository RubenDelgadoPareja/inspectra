import { Inject, Injectable } from '@nestjs/common';
import {
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { findOwnedWebsite } from './find-owned-website';

@Injectable()
export class DeleteWebsiteUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
  ) {}

  async execute(userId: string, websiteId: string): Promise<void> {
    await findOwnedWebsite(this.workspaces, this.websites, userId, websiteId);
    await this.websites.deleteById(websiteId);
  }
}
