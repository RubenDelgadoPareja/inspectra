import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ExpireAnalysesUseCase } from '../../application/use-cases/expire-analyses.use-case';
import { RunAnalysisUseCase } from '../../application/use-cases/run-analysis.use-case';
import { ANALYSIS_REPOSITORY, SITE_INSPECTOR } from '../../domain/ports/tokens';
import { TypeOrmAnalysisRepository } from '../../infrastructure/database/repositories/analysis.repository';
import { HttpSiteInspector } from '../../infrastructure/inspection/http-site-inspector';
import { SafeClient } from '../../infrastructure/inspection/safe-client';
import { databaseModule } from '../database.module';
import { AnalysisWorker } from './analysis.worker';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), databaseModule],
  providers: [
    { provide: ANALYSIS_REPOSITORY, useClass: TypeOrmAnalysisRepository },
    { provide: SafeClient, useFactory: () => new SafeClient() },
    { provide: SITE_INSPECTOR, useClass: HttpSiteInspector },
    RunAnalysisUseCase,
    ExpireAnalysesUseCase,
    AnalysisWorker,
  ],
})
export class WorkerModule {}
