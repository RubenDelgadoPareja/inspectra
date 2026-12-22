import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { AnalysisQueue } from '../../domain/ports/analysis';
import { QueueUnavailableError } from '../../domain/shared/errors';

export const ANALYSIS_QUEUE_NAME = 'analyses';

export interface AnalysisJob {
  analysisId: string;
}

const ENQUEUE_TIMEOUT_MS = 3_000;

@Injectable()
export class BullMqAnalysisQueue
  implements AnalysisQueue, OnApplicationShutdown
{
  private readonly logger = new Logger(BullMqAnalysisQueue.name);
  private readonly queue: Queue<AnalysisJob>;

  constructor(config: ConfigService) {
    this.queue = new Queue(ANALYSIS_QUEUE_NAME, {
      connection: { url: config.getOrThrow<string>('REDIS_URL') },
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: true,
        removeOnFail: true,
      },
    });
    // Without a listener, a lost connection would crash the process
    this.queue.on('error', (error) => this.logger.warn(error.message));
  }

  /**
   * BullMQ waits for Redis indefinitely, so the wait is limited here. If the
   * job is added late, the worker skips it: the analysis is already failed.
   */
  async enqueue(analysisId: string): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error('Timed out waiting for Redis')),
        ENQUEUE_TIMEOUT_MS,
      );
    });
    const added = this.queue.add('analyze', { analysisId });
    added.catch(() => {}); // may still reject after the timeout
    try {
      await Promise.race([added, timeout]);
    } catch (error) {
      this.logger.error(`Could not queue analysis ${analysisId}`, error);
      throw new QueueUnavailableError();
    } finally {
      clearTimeout(timer);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.queue.close();
  }
}
