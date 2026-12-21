import { Inject, Injectable } from '@nestjs/common';
import {
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { ResourceNotFoundError } from '../../domain/shared/errors';

@Injectable()
export class DeleteWebsiteUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
  ) {}

  async execute(userId: string, websiteId: string): Promise<void> {
    const website = await this.websites.findById(websiteId);
    if (!website) {
      throw new ResourceNotFoundError();
    }

    const workspace = await this.workspaces.findById(website.workspaceId);
    if (!workspace || workspace.userId !== userId) {
      throw new ResourceNotFoundError();
    }

    await this.websites.deleteById(websiteId);
  }
}
