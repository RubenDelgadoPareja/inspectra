import 'server-only'
import type { AuthGateway, WebsiteGateway, WorkspaceGateway } from '@/application/ports'
import { apiRequest } from './api-client'

interface AuthResponse {
  accessToken: string
}

export const authGateway: AuthGateway = {
  async register(input) {
    const body = { ...input, workspaceName: input.workspaceName || undefined }
    return (await apiRequest<AuthResponse>('/auth/register', { method: 'POST', body })).accessToken
  },
  async logIn(input) {
    return (await apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: input }))
      .accessToken
  },
}

export const workspaceGateway: WorkspaceGateway = {
  getMine: (token) => apiRequest('/workspaces', { token }),
}

export const websiteGateway: WebsiteGateway = {
  list: (token, workspaceId) =>
    apiRequest(`/workspaces/${encodeURIComponent(workspaceId)}/websites`, { token }),
  async create(token, workspaceId, input) {
    await apiRequest(`/workspaces/${encodeURIComponent(workspaceId)}/websites`, {
      method: 'POST',
      token,
      body: { url: input.url, name: input.name || undefined },
    })
  },
  delete: (token, websiteId) =>
    apiRequest(`/websites/${encodeURIComponent(websiteId)}`, { method: 'DELETE', token }),
}
