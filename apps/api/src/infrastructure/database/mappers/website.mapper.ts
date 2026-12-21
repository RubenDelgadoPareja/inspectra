import { Website } from '../../../domain/website/website';
import { WebsiteEntity } from '../entities/website.entity';

export class WebsiteMapper {
  static toDomain(entity: WebsiteEntity): Website {
    return new Website(
      entity.id,
      entity.url,
      entity.name,
      entity.workspaceId,
      entity.lastAnalysisAt,
      entity.createdAt,
    );
  }

  static toEntity(website: Website): WebsiteEntity {
    const entity = new WebsiteEntity();
    entity.id = website.id;
    entity.url = website.url;
    entity.name = website.name;
    entity.workspaceId = website.workspaceId;
    entity.lastAnalysisAt = website.lastAnalysisAt;
    entity.createdAt = website.createdAt;
    return entity;
  }
}
