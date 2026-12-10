import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  TransactionalRepositories,
  TransactionRunner,
} from '../../domain/ports/transaction';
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
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const manager = queryRunner.manager;
      const repos: TransactionalRepositories = {
        users: {
          save: async (user: User) => {
            await manager
              .getRepository(UserEntity)
              .save(UserMapper.toEntity(user));
          },
        },
        workspaces: {
          save: async (workspace: Workspace) => {
            await manager
              .getRepository(WorkspaceEntity)
              .save(WorkspaceMapper.toEntity(workspace));
          },
        },
      };
      const result = await work(repos);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
