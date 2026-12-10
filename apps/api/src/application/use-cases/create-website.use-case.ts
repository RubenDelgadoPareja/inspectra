import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Url } from '../../domain/shared/url.vo';
import { Website } from '../../domain/website/website';

export interface CreateWebsiteInput {
  workspaceId: string;
  url: string;
  name?: string;
}

@Injectable()
export class CreateWebsiteUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(WEBSITE_REPOSITORY) private readonly websites: WebsiteRepository,
  ) {}

  async execute(userId: string, input: CreateWebsiteInput): Promise<Website> {
    await this.assertOwnership(userId, input.workspaceId);

    const url = Url.create(input.url);
    const website = new Website(
      randomUUID(),
      url.value,
      input.name?.trim() || null,
      input.workspaceId,
      null,
      new Date(),
    );

    await this.websites.save(website);
    return website;
  }

  protected async assertOwnership(
    userId: string,
    workspaceId: string,
  ): Promise<void> {
    const workspace = await this.workspaces.findById(workspaceId);
    if (!workspace || workspace.userId !== userId) {
      throw new ResourceNotFoundError();
    }
  }
}
