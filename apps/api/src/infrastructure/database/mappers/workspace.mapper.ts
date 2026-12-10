import { Workspace, WorkspacePlan } from '../../../domain/workspace/workspace';
import { WorkspaceEntity } from '../entities/workspace.entity';

export class WorkspaceMapper {
  static toDomain(entity: WorkspaceEntity): Workspace {
    return new Workspace(
      entity.id,
      entity.name,
      entity.slug,
      entity.plan as WorkspacePlan,
      entity.userId,
      entity.createdAt,
    );
  }

  static toEntity(workspace: Workspace): WorkspaceEntity {
    const entity = new WorkspaceEntity();
    entity.id = workspace.id;
    entity.name = workspace.name;
    entity.slug = workspace.slug;
    entity.plan = workspace.plan;
    entity.userId = workspace.userId;
    entity.createdAt = workspace.createdAt;
    return entity;
  }
}
