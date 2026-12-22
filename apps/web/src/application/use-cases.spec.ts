import type { Analysis } from '@/domain/analysis'
import { loadWebsite, startAnalysis } from './analyses'
import {
  AnalysisAlreadyActiveError,
  ApiUnavailableError,
  InvalidCredentialsError,
  NotFoundError,
  UnauthorizedError,
} from '@/domain/errors'
import { logIn, register } from './auth'
import type {
  AnalysisGateway,
  AuthGateway,
  SessionStore,
  WebsiteGateway,
  WorkspaceGateway,
} from './ports'
import { addWebsite, deleteWebsite, loadDashboard } from './websites'

const website = { id: 's1', url: 'https://example.com', name: null, lastAnalysisAt: null }

function makeAuth() {
  const auth: jest.Mocked<AuthGateway> = {
    register: jest.fn().mockResolvedValue('new-token'),
    logIn: jest.fn().mockResolvedValue('token'),
  }
  const sessions: jest.Mocked<SessionStore> = {
    getToken: jest.fn(),
    start: jest.fn(),
    end: jest.fn(),
  }
  return { auth, sessions }
}

function makeWebsites() {
  const workspaces: jest.Mocked<WorkspaceGateway> = {
    getMine: jest.fn().mockResolvedValue({ id: 'w1', name: 'Agency' }),
  }
  const websites: jest.Mocked<WebsiteGateway> = {
    get: jest.fn().mockResolvedValue(website),
    list: jest.fn().mockResolvedValue([website]),
    create: jest.fn(),
    delete: jest.fn(),
  }
  return { workspaces, websites }
}

describe('auth use cases', () => {
  const credentials = { email: 'a@example.com', password: 'password123' }

  it('starts a session after registering', async () => {
    const deps = makeAuth()
    await register(deps, credentials)
    expect(deps.sessions.start).toHaveBeenCalledWith('new-token')
  })

  it('starts a session after logging in', async () => {
    const deps = makeAuth()
    await logIn(deps, credentials)
    expect(deps.sessions.start).toHaveBeenCalledWith('token')
  })

  it('does not start a session with invalid credentials', async () => {
    const deps = makeAuth()
    deps.auth.logIn.mockRejectedValue(new InvalidCredentialsError())
    await expect(logIn(deps, credentials)).rejects.toThrow(InvalidCredentialsError)
    expect(deps.sessions.start).not.toHaveBeenCalled()
  })
})

describe('website use cases', () => {
  it('loads the workspace with its own websites', async () => {
    const deps = makeWebsites()
    await expect(loadDashboard(deps, 't')).resolves.toEqual({
      workspace: { id: 'w1', name: 'Agency' },
      websites: [website],
    })
    expect(deps.websites.list).toHaveBeenCalledWith('t', 'w1')
  })

  it("adds a website to the user's workspace", async () => {
    const deps = makeWebsites()
    await addWebsite(deps, 't', { url: 'example.com' })
    expect(deps.websites.create).toHaveBeenCalledWith('t', 'w1', { url: 'example.com' })
  })

  it('treats an already deleted website as success', async () => {
    const deps = makeWebsites()
    deps.websites.delete.mockRejectedValue(new NotFoundError())
    await expect(deleteWebsite(deps, 't', 's1')).resolves.toBeUndefined()
  })

  it('propagates other deletion failures', async () => {
    const deps = makeWebsites()
    deps.websites.delete.mockRejectedValue(new UnauthorizedError())
    await expect(deleteWebsite(deps, 't', 's1')).rejects.toThrow(UnauthorizedError)
  })
})

describe('analysis use cases', () => {
  const makeAnalyses = (): jest.Mocked<AnalysisGateway> => ({
    start: jest.fn(),
    latest: jest.fn().mockResolvedValue(null),
  })

  it('loads a website with its latest analysis', async () => {
    const { websites } = makeWebsites()
    await expect(loadWebsite({ websites, analyses: makeAnalyses() }, 't', 's1')).resolves.toEqual({
      website,
      analysis: null,
    })
  })

  it('returns the started analysis without depending on another request', async () => {
    const analyses = makeAnalyses()
    const started = { id: 'a1', status: 'pending' } as Analysis
    analyses.start.mockResolvedValue(started)
    analyses.latest.mockRejectedValue(new ApiUnavailableError('down'))
    await expect(startAnalysis({ analyses }, 't', 's1')).resolves.toBe(started)
  })

  it('follows an analysis that was already active', async () => {
    const analyses = makeAnalyses()
    analyses.start.mockRejectedValue(new AnalysisAlreadyActiveError())
    const active = { id: 'a1', status: 'running' } as Analysis
    analyses.latest.mockResolvedValue(active)
    await expect(startAnalysis({ analyses }, 't', 's1')).resolves.toBe(active)
  })

  it('propagates other failures', async () => {
    const analyses = makeAnalyses()
    analyses.start.mockRejectedValue(new ApiUnavailableError('down'))
    await expect(startAnalysis({ analyses }, 't', 's1')).rejects.toThrow(ApiUnavailableError)
  })
})
