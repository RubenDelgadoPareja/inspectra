import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CreateWebsiteUseCase } from '../../application/use-cases/create-website.use-case';
import { DeleteWebsiteUseCase } from '../../application/use-cases/delete-website.use-case';
import { GetWebsiteUseCase } from '../../application/use-cases/get-website.use-case';
import { ListWebsitesUseCase } from '../../application/use-cases/list-websites.use-case';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { toWebsiteResponse } from '../common/responses';
import { CreateWebsiteDto } from './dto/create-website.dto';

@Controller()
export class WebsitesController {
  constructor(
    private readonly createWebsiteUseCase: CreateWebsiteUseCase,
    private readonly listWebsitesUseCase: ListWebsitesUseCase,
    private readonly getWebsiteUseCase: GetWebsiteUseCase,
    private readonly deleteWebsiteUseCase: DeleteWebsiteUseCase,
  ) {}

  @Post('workspaces/:workspaceId/websites')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateWebsiteDto,
  ) {
    const website = await this.createWebsiteUseCase.execute(user.userId, {
      workspaceId,
      url: dto.url,
      name: dto.name,
    });
    return toWebsiteResponse(website);
  }

  @Get('workspaces/:workspaceId/websites')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    const websites = await this.listWebsitesUseCase.execute(
      user.userId,
      workspaceId,
    );
    return websites.map(toWebsiteResponse);
  }

  @Get('websites/:id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return toWebsiteResponse(
      await this.getWebsiteUseCase.execute(user.userId, id),
    );
  }

  @Delete('websites/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteWebsiteUseCase.execute(user.userId, id);
  }
}
