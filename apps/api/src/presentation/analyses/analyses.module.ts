import { Module } from '@nestjs/common';
import { GetLatestAnalysisUseCase } from '../../application/use-cases/get-latest-analysis.use-case';
import { StartAnalysisUseCase } from '../../application/use-cases/start-analysis.use-case';
import { ANALYSIS_QUEUE, ANALYSIS_REPOSITORY } from '../../domain/ports/tokens';
import { TypeOrmAnalysisRepository } from '../../infrastructure/database/repositories/analysis.repository';
import { BullMqAnalysisQueue } from '../../infrastructure/queue/analysis-queue';
import { WebsitesModule } from '../websites/websites.module';
import { AnalysesController } from './analyses.controller';

@Module({
  imports: [WebsitesModule],
  controllers: [AnalysesController],
  providers: [
    { provide: ANALYSIS_REPOSITORY, useClass: TypeOrmAnalysisRepository },
    { provide: ANALYSIS_QUEUE, useClass: BullMqAnalysisQueue },
    StartAnalysisUseCase,
    GetLatestAnalysisUseCase,
  ],
})
export class AnalysesModule {}
