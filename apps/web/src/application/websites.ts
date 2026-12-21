import { NotFoundError } from '@/domain/errors'
import type { Website, Workspace } from '@/domain/workspace'
import type { NewWebsite, WebsiteGateway, WorkspaceGateway } from './ports'

interface WebsiteDeps {
  workspaces: WorkspaceGateway
  websites: WebsiteGateway
}

export interface Dashboard {
  workspace: Workspace
  websites: Website[]
}

export async function loadDashboard(deps: WebsiteDeps, token: string): Promise<Dashboard> {
  const workspace = await deps.workspaces.getMine(token)
  return { workspace, websites: await deps.websites.list(token, workspace.id) }
}

export async function addWebsite(
  deps: WebsiteDeps,
  token: string,
  input: NewWebsite,
): Promise<void> {
  const workspace = await deps.workspaces.getMine(token)
  await deps.websites.create(token, workspace.id, input)
}

/** Deleting a website that is already gone counts as success. */
export async function deleteWebsite(
  deps: Pick<WebsiteDeps, 'websites'>,
  token: string,
  websiteId: string,
): Promise<void> {
  try {
    await deps.websites.delete(token, websiteId)
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error
  }
}
