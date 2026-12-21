/** @jest-environment node */
import { ApiUnavailableError, UnauthorizedError } from '@/domain/errors'
import { workspaceGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'
import { GET as expireSession } from '../session/expired/route'
import { mutateWithSession, readWithSession, redirectIfSignedIn } from './session'

jest.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
}))
jest.mock('@/infrastructure/session-store', () => ({
  cookieSessionStore: { getToken: jest.fn(), start: jest.fn(), end: jest.fn() },
}))
jest.mock('@/infrastructure/gateways', () => ({ workspaceGateway: { getMine: jest.fn() } }))

const sessions = jest.mocked(cookieSessionStore)
const getMine = jest.mocked(workspaceGateway.getMine)
const reject = (error: Error) => () => Promise.reject(error)

beforeEach(() => {
  jest.clearAllMocks()
  sessions.getToken.mockResolvedValue('jwt')
})

it('requires a session cookie', async () => {
  sessions.getToken.mockResolvedValue(null)
  const work = jest.fn()
  await expect(readWithSession(work)).rejects.toThrow('redirect:/login')
  await expect(mutateWithSession(work)).rejects.toThrow('redirect:/login')
  expect(work).not.toHaveBeenCalled()
})

it('passes the token and returns the result', async () => {
  await expect(readWithSession(async (token) => token)).resolves.toBe('jwt')
  await expect(mutateWithSession(async (token) => token)).resolves.toBe('jwt')
})

it('sends rejected reads through the route handler that clears the cookie', async () => {
  await expect(readWithSession(reject(new UnauthorizedError()))).rejects.toThrow(
    'redirect:/session/expired',
  )
  await expect(expireSession()).rejects.toThrow('redirect:/login?expired=1')
  expect(sessions.end).toHaveBeenCalledTimes(1)
})

it('clears the cookie when a mutation is rejected', async () => {
  await expect(mutateWithSession(reject(new UnauthorizedError()))).rejects.toThrow(
    'redirect:/login?expired=1',
  )
  expect(sessions.end).toHaveBeenCalledTimes(1)
})

it('keeps the session on other failures', async () => {
  const error = new ApiUnavailableError('down')
  await expect(readWithSession(reject(error))).rejects.toBe(error)
  await expect(mutateWithSession(reject(error))).rejects.toBe(error)
  expect(sessions.end).not.toHaveBeenCalled()
})

describe('redirectIfSignedIn', () => {
  it('redirects only when the API accepts the token', async () => {
    getMine.mockResolvedValue({ id: 'w1', name: 'Agency' })
    await expect(redirectIfSignedIn()).rejects.toThrow('redirect:/dashboard')
  })

  it.each([new UnauthorizedError(), new ApiUnavailableError('down')])(
    'stays on the page on %s',
    async (error) => {
      getMine.mockRejectedValue(error)
      await expect(redirectIfSignedIn()).resolves.toBeUndefined()
    },
  )
})
