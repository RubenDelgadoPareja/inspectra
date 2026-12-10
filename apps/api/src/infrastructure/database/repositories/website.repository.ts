import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebsiteRepository } from '../../../domain/ports/repositories';
import { Website } from '../../../domain/website/website';
import { WebsiteEntity } from '../entities/website.entity';
import { WebsiteMapper } from '../mappers/website.mapper';

@Injectable()
export class TypeOrmWebsiteRepository implements WebsiteRepository {
  constructor(
    @InjectRepository(WebsiteEntity)
    private readonly repository: Repository<WebsiteEntity>,
  ) {}

  async save(website: Website): Promise<void> {
    await this.repository.save(WebsiteMapper.toEntity(website));
  }

  async findById(id: string): Promise<Website | null> {
    const entity = await this.repository.findOneBy({ id });
    return entity ? WebsiteMapper.toDomain(entity) : null;
  }

  async listByWorkspaceId(workspaceId: string): Promise<Website[]> {
    const entities = await this.repository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });
    return entities.map((entity) => WebsiteMapper.toDomain(entity));
  }

  async deleteById(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
