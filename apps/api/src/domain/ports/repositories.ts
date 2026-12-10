import { User } from '../user/user';
import { Workspace } from '../workspace/workspace';
import { Website } from '../website/website';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<void>;
}

export interface WorkspaceRepository {
  save(workspace: Workspace): Promise<void>;
  findById(id: string): Promise<Workspace | null>;
  findByUserId(userId: string): Promise<Workspace | null>;
  existsBySlug(slug: string): Promise<boolean>;
}

export interface WebsiteRepository {
  save(website: Website): Promise<void>;
  findById(id: string): Promise<Website | null>;
  listByWorkspaceId(workspaceId: string): Promise<Website[]>;
  deleteById(id: string): Promise<void>;
}
