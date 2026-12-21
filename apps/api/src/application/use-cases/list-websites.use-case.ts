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
import { Website } from '../../domain/website/website';

@Injectable()
export class ListWebsitesUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
  ) {}

  async execute(userId: string, workspaceId: string): Promise<Website[]> {
    const workspace = await this.workspaces.findById(workspaceId);
    if (!workspace || workspace.userId !== userId) {
      throw new ResourceNotFoundError();
    }
    return this.websites.listByWorkspaceId(workspaceId);
  }
}
