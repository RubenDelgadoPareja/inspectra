import { Column, Entity, Index, OneToMany, PrimaryColumn } from 'typeorm';
import type {
  AnalysisFailureReason,
  AnalysisStatus,
  FindingModule,
} from '../../../domain/analysis/analysis';
import { FindingEntity } from './finding.entity';

@Entity({ name: 'analyses' })
@Index('idx_analyses_website_created', ['websiteId', 'createdAt'])
export class AnalysisEntity {
  @PrimaryColumn('uuid')
  id!: string;

  // At most one active analysis per website
  @Index('uq_analyses_active_website', {
    unique: true,
    where: `status IN ('pending', 'running')`,
  })
  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ type: 'varchar', length: 20 })
  status!: AnalysisStatus;

  @Column({
    name: 'failure_reason',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  failureReason!: AnalysisFailureReason | null;

  @Column({ name: 'final_url', type: 'text', nullable: true })
  finalUrl!: string | null;

  @Column({ name: 'status_code', type: 'integer', nullable: true })
  statusCode!: number | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt!: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ type: 'varchar', length: 20, array: true, default: () => `'{}'` })
  modules!: FindingModule[];

  @OneToMany(() => FindingEntity, (finding) => finding.analysis)
  findings!: FindingEntity[];
}
