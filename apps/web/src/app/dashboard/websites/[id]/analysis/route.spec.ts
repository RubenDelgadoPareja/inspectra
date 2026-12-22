/** @jest-environment node */
import { ApiUnavailableError, NotFoundError, UnauthorizedError } from '@/domain/errors'
import { analysisGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'
import { GET } from './route'

jest.mock('@/infrastructure/session-store', () => ({ cookieSessionStore: { getToken: jest.fn() } }))
jest.mock('@/infrastructure/gateways', () => ({ analysisGateway: { latest: jest.fn() } }))

const latest = jest.mocked(analysisGateway.latest)
const get = () => GET(new Request('http://localhost/x'), { params: Promise.resolve({ id: 's1' }) })

beforeEach(() => jest.mocked(cookieSessionStore.getToken).mockResolvedValue('jwt'))

it('returns the latest analysis', async () => {
  latest.mockResolvedValue({ id: 'a1' } as never)
  await expect((await get()).json()).resolves.toEqual({ id: 'a1' })
  expect(latest).toHaveBeenCalledWith('jwt', 's1')
})

it('requires a session', async () => {
  jest.mocked(cookieSessionStore.getToken).mockResolvedValue(null)
  expect((await get()).status).toBe(401)
})

it.each([
  [new UnauthorizedError(), 401],
  [new NotFoundError(), 404],
  [new ApiUnavailableError('down'), 502],
])('maps %s to %i', async (error, status) => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  latest.mockRejectedValue(error)
  expect((await get()).status).toBe(status)
})
