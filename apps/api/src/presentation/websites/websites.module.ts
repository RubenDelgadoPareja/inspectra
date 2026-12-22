import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateWebsiteUseCase } from '../../application/use-cases/create-website.use-case';
import { DeleteWebsiteUseCase } from '../../application/use-cases/delete-website.use-case';
import { GetWebsiteUseCase } from '../../application/use-cases/get-website.use-case';
import { ListWebsitesUseCase } from '../../application/use-cases/list-websites.use-case';
import {
  WEBSITE_REPOSITORY,
  WORKSPACE_REPOSITORY,
} from '../../domain/ports/tokens';
import { WebsiteEntity } from '../../infrastructure/database/entities/website.entity';
import { WorkspaceEntity } from '../../infrastructure/database/entities/workspace.entity';
import { TypeOrmWebsiteRepository } from '../../infrastructure/database/repositories/website.repository';
import { TypeOrmWorkspaceRepository } from '../../infrastructure/database/repositories/workspace.repository';
import { WebsitesController } from './websites.controller';

@Module({
  imports: [TypeOrmModule.forFeature([WebsiteEntity, WorkspaceEntity])],
  controllers: [WebsitesController],
  providers: [
    { provide: WORKSPACE_REPOSITORY, useClass: TypeOrmWorkspaceRepository },
    { provide: WEBSITE_REPOSITORY, useClass: TypeOrmWebsiteRepository },
    CreateWebsiteUseCase,
    ListWebsitesUseCase,
    GetWebsiteUseCase,
    DeleteWebsiteUseCase,
  ],
  exports: [WORKSPACE_REPOSITORY, WEBSITE_REPOSITORY],
})
export class WebsitesModule {}
