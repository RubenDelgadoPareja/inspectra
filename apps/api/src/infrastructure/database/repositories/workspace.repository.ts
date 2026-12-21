import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceRepository } from '../../../domain/ports/repositories';
import { Workspace } from '../../../domain/workspace/workspace';
import { WorkspaceEntity } from '../entities/workspace.entity';
import { WorkspaceMapper } from '../mappers/workspace.mapper';

@Injectable()
export class TypeOrmWorkspaceRepository implements WorkspaceRepository {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly repository: Repository<WorkspaceEntity>,
  ) {}

  async save(workspace: Workspace): Promise<void> {
    await this.repository.save(WorkspaceMapper.toEntity(workspace));
  }

  async findById(id: string): Promise<Workspace | null> {
    const entity = await this.repository.findOneBy({ id });
    return entity ? WorkspaceMapper.toDomain(entity) : null;
  }

  async findByUserId(userId: string): Promise<Workspace | null> {
    const entity = await this.repository.findOneBy({ userId });
    return entity ? WorkspaceMapper.toDomain(entity) : null;
  }

  async existsBySlug(slug: string): Promise<boolean> {
    return this.repository.existsBy({ slug });
  }
}
