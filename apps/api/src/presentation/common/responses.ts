import { Workspace } from '../../domain/workspace/workspace';
import { Website } from '../../domain/website/website';

/**
 * Explicit API responses — never leak domain objects directly
 * (e.g. a user's passwordHash must never reach the wire).
 */
export function toWorkspaceResponse(workspace: Workspace) {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    plan: workspace.plan,
    createdAt: workspace.createdAt,
  };
}

export function toWebsiteResponse(website: Website) {
  return {
    id: website.id,
    url: website.url,
    name: website.name,
    workspaceId: website.workspaceId,
    lastAnalysisAt: website.lastAnalysisAt,
    createdAt: website.createdAt,
  };
}
