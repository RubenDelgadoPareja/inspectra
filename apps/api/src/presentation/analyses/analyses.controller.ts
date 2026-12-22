import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { GetLatestAnalysisUseCase } from '../../application/use-cases/get-latest-analysis.use-case';
import { StartAnalysisUseCase } from '../../application/use-cases/start-analysis.use-case';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { toAnalysisResponse } from '../common/responses';

@Controller('websites/:websiteId/analyses')
export class AnalysesController {
  constructor(
    private readonly startAnalysisUseCase: StartAnalysisUseCase,
    private readonly getLatestAnalysisUseCase: GetLatestAnalysisUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async start(
    @CurrentUser() user: AuthenticatedUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
  ) {
    const { id, status } = await this.startAnalysisUseCase.execute(
      user.userId,
      websiteId,
    );
    return { id, status };
  }

  @Get('latest')
  async latest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
  ) {
    const analysis = await this.getLatestAnalysisUseCase.execute(
      user.userId,
      websiteId,
    );
    return { analysis: analysis && toAnalysisResponse(analysis) };
  }
}
