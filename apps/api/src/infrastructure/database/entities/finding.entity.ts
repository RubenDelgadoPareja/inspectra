import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
} from 'typeorm';
import type {
  FindingModule,
  FindingSeverity,
} from '../../../domain/analysis/analysis';
import { AnalysisEntity } from './analysis.entity';

@Entity({ name: 'findings' })
export class FindingEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_findings_analysis_id')
  @Column({ name: 'analysis_id', type: 'uuid' })
  analysisId!: string;

  @ManyToOne(() => AnalysisEntity, (analysis) => analysis.findings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'analysis_id' })
  analysis!: Relation<AnalysisEntity>;

  @Column({ type: 'varchar', length: 20 })
  module!: FindingModule;

  @Column({ type: 'varchar', length: 100 })
  key!: string;

  @Column({ type: 'varchar', length: 20 })
  severity!: FindingSeverity;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text' })
  impact!: string;

  @Column({ type: 'text' })
  recommendation!: string;

  @Column({ name: 'reference_url', type: 'text' })
  referenceUrl!: string;

  @Column({ type: 'text', nullable: true })
  evidence!: string | null;
}
