import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GetWorkspaceUseCase } from '../../application/use-cases/get-workspace.use-case';
import { WORKSPACE_REPOSITORY } from '../../domain/ports/tokens';
import { WorkspaceEntity } from '../../infrastructure/database/entities/workspace.entity';
import { TypeOrmWorkspaceRepository } from '../../infrastructure/database/repositories/workspace.repository';
import { WorkspacesController } from './workspaces.controller';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceEntity])],
  controllers: [WorkspacesController],
  providers: [
    { provide: WORKSPACE_REPOSITORY, useClass: TypeOrmWorkspaceRepository },
    GetWorkspaceUseCase,
  ],
})
export class WorkspacesModule {}
