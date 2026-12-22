import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import {
  Analysis,
  AnalysisFailureReason,
  AnalysisResult,
  sortFindings,
} from '../../../domain/analysis/analysis';
import { AnalysisRepository } from '../../../domain/ports/analysis';
import { AnalysisAlreadyActiveError } from '../../../domain/shared/errors';
import { AnalysisEntity } from '../entities/analysis.entity';
import { FindingEntity } from '../entities/finding.entity';
import { WebsiteEntity } from '../entities/website.entity';
import { isUniqueViolation } from '../unique-violation';

const ACTIVE = In(['pending', 'running']);

/**
 * Each status change is a single conditional UPDATE, so concurrent workers
 * and the expiry task cannot overwrite each other's outcome.
 */
@Injectable()
export class TypeOrmAnalysisRepository implements AnalysisRepository {
  constructor(private readonly dataSource: DataSource) {}

  async createPending(
    id: string,
    websiteId: string,
    now: Date,
  ): Promise<Analysis> {
    const row = {
      id,
      websiteId,
      status: 'pending' as const,
      failureReason: null,
      finalUrl: null,
      statusCode: null,
      createdAt: now,
      startedAt: null,
      completedAt: null,
      modules: [],
    };
    try {
      await this.dataSource.manager.insert(AnalysisEntity, row);
    } catch (error) {
      if (isUniqueViolation(error, 'uq_analyses_active_website')) {
        throw new AnalysisAlreadyActiveError();
      }
      throw error;
    }
    return { ...row, findings: [] };
  }

  async claim(id: string, now: Date): Promise<{ url: string } | null> {
    const { manager } = this.dataSource;
    const { affected } = await manager.update(
      AnalysisEntity,
      { id, status: 'pending' },
      { status: 'running', startedAt: now },
    );
    if (!affected) return null;

    const website = await manager
      .createQueryBuilder(WebsiteEntity, 'website')
      .innerJoin(AnalysisEntity, 'a', 'a.website_id = website.id')
      .where('a.id = :id', { id })
      .getOne();
    return website && { url: website.url };
  }

  async complete(id: string, result: AnalysisResult, now: Date): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const { affected } = await manager.update(
        AnalysisEntity,
        { id, status: 'running' },
        {
          status: 'completed',
          finalUrl: result.finalUrl,
          statusCode: result.statusCode,
          completedAt: now,
          modules: [...result.modules],
        },
      );
      if (!affected) return;

      await manager.insert(
        FindingEntity,
        result.findings.map((finding) => ({ ...finding, analysisId: id })),
      );
      const { websiteId } = await manager.findOneByOrFail(AnalysisEntity, {
        id,
      });
      await manager.update(WebsiteEntity, websiteId, { lastAnalysisAt: now });
    });
  }

  async fail(
    id: string,
    reason: AnalysisFailureReason,
    now: Date,
  ): Promise<void> {
    await this.dataSource.manager.update(
      AnalysisEntity,
      { id, status: ACTIVE },
      { status: 'failed', failureReason: reason, completedAt: now },
    );
  }

  async failStale(cutoff: Date, now: Date): Promise<number> {
    const { affected } = await this.dataSource.manager
      .createQueryBuilder()
      .update(AnalysisEntity)
      .set({ status: 'failed', failureReason: 'interrupted', completedAt: now })
      .where(`status IN ('pending', 'running')`)
      .andWhere('COALESCE(started_at, created_at) < :cutoff', { cutoff })
      .execute();
    return affected ?? 0;
  }

  async findLatest(websiteId: string): Promise<Analysis | null> {
    const entity = await this.dataSource.manager.findOne(AnalysisEntity, {
      where: { websiteId },
      order: { createdAt: 'DESC' },
      relations: { findings: true },
    });
    if (!entity) return null;
    return {
      ...entity,
      findings: sortFindings(
        entity.findings.map((finding) => ({
          module: finding.module,
          key: finding.key,
          severity: finding.severity,
          title: finding.title,
          description: finding.description,
          impact: finding.impact,
          recommendation: finding.recommendation,
          referenceUrl: finding.referenceUrl,
          evidence: finding.evidence,
        })),
      ),
    };
  }
}
