import { Controller, Get } from '@nestjs/common';
import { GetWorkspaceUseCase } from '../../application/use-cases/get-workspace.use-case';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { toWorkspaceResponse } from '../common/responses';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly getWorkspaceUseCase: GetWorkspaceUseCase) {}

  @Get()
  async findMine(@CurrentUser() user: AuthenticatedUser) {
    const workspace = await this.getWorkspaceUseCase.execute(user.userId);
    return toWorkspaceResponse(workspace);
  }
}
