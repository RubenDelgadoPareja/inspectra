import {
  WebsiteRepository,
  WorkspaceRepository,
} from '../../domain/ports/repositories';
import { ResourceNotFoundError } from '../../domain/shared/errors';
import { Website } from '../../domain/website/website';

/** @throws ResourceNotFoundError if it does not exist or is someone else's */
export async function findOwnedWebsite(
  workspaces: WorkspaceRepository,
  websites: WebsiteRepository,
  userId: string,
  websiteId: string,
): Promise<Website> {
  const website = await websites.findById(websiteId);
  const workspace = website && (await workspaces.findById(website.workspaceId));
  if (!website || workspace?.userId !== userId) {
    throw new ResourceNotFoundError();
  }
  return website;
}
