import { Inject, Injectable } from '@nestjs/common';
import { WORKSPACE_REPOSITORY } from '../../domain/ports/tokens';
import { WorkspaceRepository } from '../../domain/ports/repositories';
import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Workspace } from '../../domain/workspace/workspace';

@Injectable()
export class GetWorkspaceUseCase {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
  ) {}

  async execute(userId: string): Promise<Workspace> {
    const workspace = await this.workspaces.findByUserId(userId);
    if (!workspace) {
      throw new ResourceNotFoundError();
    }
    return workspace;
  }
}
