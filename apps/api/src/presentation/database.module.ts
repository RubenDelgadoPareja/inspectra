import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  databaseEntities,
  databaseMigrations,
} from '../infrastructure/database/data-source';

/** Shared by the API and the worker. */
export const databaseModule = TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres' as const,
    url: config.getOrThrow<string>('DATABASE_URL'),
    entities: databaseEntities,
    migrations: databaseMigrations,
    synchronize: false,
  }),
});
