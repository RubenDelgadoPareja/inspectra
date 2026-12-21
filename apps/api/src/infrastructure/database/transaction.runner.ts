import { Injectable } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import {
  TransactionalRepositories,
  TransactionRunner,
} from '../../domain/ports/transaction';
import {
  EmailAlreadyRegisteredError,
  SlugAlreadyTakenError,
} from '../../domain/shared/errors';
import { User } from '../../domain/user/user';
import { Workspace } from '../../domain/workspace/workspace';
import { UserEntity } from './entities/user.entity';
import { WorkspaceEntity } from './entities/workspace.entity';
import { UserMapper } from './mappers/user.mapper';
import { WorkspaceMapper } from './mappers/workspace.mapper';

@Injectable()
export class TypeOrmTransactionRunner implements TransactionRunner {
  constructor(private readonly dataSource: DataSource) {}

  async run<T>(
    work: (repos: TransactionalRepositories) => Promise<T>,
  ): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const manager = queryRunner.manager;
      const repos: TransactionalRepositories = {
        users: {
          save: async (user: User) => {
            try {
              await manager
                .getRepository(UserEntity)
                .save(UserMapper.toEntity(user));
            } catch (error) {
              // Concurrent registrations can both pass the use case's
              // pre-check; the unique email constraint decides the winner.
              if (isUniqueViolation(error, 'users_email_key')) {
                throw new EmailAlreadyRegisteredError();
              }
              throw error;
            }
          },
        },
        workspaces: {
          save: async (workspace: Workspace) => {
            try {
              await manager
                .getRepository(WorkspaceEntity)
                .save(WorkspaceMapper.toEntity(workspace));
            } catch (error) {
              if (isUniqueViolation(error, 'workspaces_slug_key')) {
                throw new SlugAlreadyTakenError();
              }
              throw error;
            }
          },
        },
      };
      const result = await work(repos);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

const UNIQUE_VIOLATION = '23505';

function isUniqueViolation(error: unknown, constraint: string): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as {
    code?: string;
    constraint?: string;
  };
  return (
    driverError.code === UNIQUE_VIOLATION &&
    driverError.constraint === constraint
  );
}
