import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { ExpireAnalysesUseCase } from '../../application/use-cases/expire-analyses.use-case';
import { RunAnalysisUseCase } from '../../application/use-cases/run-analysis.use-case';
import {
  ANALYSIS_QUEUE_NAME,
  AnalysisJob,
} from '../../infrastructure/queue/analysis-queue';

const CONCURRENCY = 5;
const EXPIRY_INTERVAL_MS = 60_000;

@Injectable()
export class AnalysisWorker
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(AnalysisWorker.name);
  private worker?: Worker<AnalysisJob>;
  private expiryTimer?: NodeJS.Timeout;

  constructor(
    private readonly config: ConfigService,
    private readonly runAnalysis: RunAnalysisUseCase,
    private readonly expireAnalyses: ExpireAnalysesUseCase,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.expire();
    this.expiryTimer = setInterval(
      () => void this.expire(),
      EXPIRY_INTERVAL_MS,
    );
    this.worker = new Worker(
      ANALYSIS_QUEUE_NAME,
      (job) => this.runAnalysis.execute(job.data.analysisId),
      {
        connection: {
          url: this.config.getOrThrow<string>('REDIS_URL'),
          maxRetriesPerRequest: null,
        },
        concurrency: CONCURRENCY,
      },
    );
    this.worker.on('error', (error) => this.logger.warn(error.message));
    this.worker.on('failed', (job, error) =>
      this.logger.error(`Job ${job?.data.analysisId} failed`, error),
    );
    this.logger.log('Waiting for analyses');
  }

  /** Lets running analyses finish. */
  async onApplicationShutdown(): Promise<void> {
    clearInterval(this.expiryTimer);
    await this.worker?.close();
  }

  private async expire(): Promise<void> {
    try {
      const expired = await this.expireAnalyses.execute();
      if (expired > 0) this.logger.warn(`Expired ${expired} analyses`);
    } catch (error) {
      this.logger.error('Could not expire analyses', error);
    }
  }
}
