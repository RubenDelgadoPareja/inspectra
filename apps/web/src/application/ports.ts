import type { Website, Workspace } from '@/domain/workspace'

export interface Credentials {
  email: string
  password: string
}

export interface Registration extends Credentials {
  workspaceName?: string
}

export interface NewWebsite {
  url: string
  name?: string
}

export interface AuthGateway {
  register(input: Registration): Promise<string>
  logIn(input: Credentials): Promise<string>
}

export interface WorkspaceGateway {
  getMine(token: string): Promise<Workspace>
}

export interface WebsiteGateway {
  list(token: string, workspaceId: string): Promise<Website[]>
  create(token: string, workspaceId: string, input: NewWebsite): Promise<void>
  delete(token: string, websiteId: string): Promise<void>
}

export interface SessionStore {
  getToken(): Promise<string | null>
  start(token: string): Promise<void>
  end(): Promise<void>
}
