import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { AnalysisEntity } from './entities/analysis.entity';
import { FindingEntity } from './entities/finding.entity';
import { UserEntity } from './entities/user.entity';
import { WorkspaceEntity } from './entities/workspace.entity';
import { WebsiteEntity } from './entities/website.entity';

loadEnv();

export const databaseEntities = [
  UserEntity,
  WorkspaceEntity,
  WebsiteEntity,
  AnalysisEntity,
  FindingEntity,
];
export const databaseMigrations = [`${__dirname}/migrations/*{.ts,.js}`];

/**
 * CLI-compatible DataSource (migration:run / migration:revert) and the
 * source of truth for NestJS module wiring. `synchronize` is always off —
 * the schema is managed exclusively by versioned migrations.
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: databaseEntities,
  migrations: databaseMigrations,
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});
