/** @jest-environment node */
import {
  AnalysisAlreadyActiveError,
  ApiUnavailableError,
  EmailTakenError,
  InvalidCredentialsError,
  NotFoundError,
  UnauthorizedError,
} from '@/domain/errors'
import { apiRequest } from './api-client'
import { authGateway, websiteGateway } from './gateways'

const fetchMock = jest.spyOn(globalThis, 'fetch')
const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(status === 204 ? null : typeof body === 'string' ? body : JSON.stringify(body), {
      status,
    }),
  )

beforeEach(() => {
  fetchMock.mockReset()
  process.env.API_URL = 'http://api.test/'
})

describe('apiRequest', () => {
  it('sends the token and never caches', async () => {
    respond(200, { id: 'w1' })
    await expect(apiRequest('/workspaces', { token: 'secret' })).resolves.toEqual({ id: 'w1' })
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.test/api/workspaces',
      expect.objectContaining({
        cache: 'no-store',
        headers: { Authorization: 'Bearer secret' },
        signal: expect.any(AbortSignal),
      }),
    )
  })

  it.each([
    [401, 'InvalidCredentialsError', InvalidCredentialsError],
    [401, 'Unauthorized', UnauthorizedError],
    [404, 'ResourceNotFoundError', NotFoundError],
    [409, 'EmailAlreadyRegisteredError', EmailTakenError],
    [409, 'AnalysisAlreadyActiveError', AnalysisAlreadyActiveError],
    [503, 'QueueUnavailableError', ApiUnavailableError],
    [500, 'Internal Server Error', ApiUnavailableError],
    [429, 'Too Many Requests', ApiUnavailableError],
  ])('maps %i %s', async (status, error, expected) => {
    respond(status, { error, message: 'x' })
    await expect(apiRequest('/x')).rejects.toBeInstanceOf(expected)
  })

  it('exposes the reason of a rejected URL', async () => {
    respond(400, { error: 'InvalidUrlError', message: 'Invalid URL: Localhost not allowed' })
    await expect(apiRequest('/x')).rejects.toMatchObject({
      name: 'InvalidWebsiteUrlError',
      reason: 'Localhost not allowed',
    })
  })

  it('keeps every DTO validation message', async () => {
    respond(400, { error: 'Bad Request', message: ['one', 'two'] })
    await expect(apiRequest('/x')).rejects.toMatchObject({
      name: 'ValidationError',
      messages: ['one', 'two'],
    })
  })

  it.each([200, 502])('treats a non-JSON %i as unavailable', async (status) => {
    respond(status, '<html>')
    await expect(apiRequest('/x')).rejects.toBeInstanceOf(ApiUnavailableError)
  })

  it('hides tokens and bodies when the API is unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    const error = await apiRequest('/x', {
      method: 'POST',
      token: 'secret',
      body: { password: 'hunter22' },
    }).catch((e: Error) => e)
    expect(error).toBeInstanceOf(ApiUnavailableError)
    expect(String((error as Error).stack)).not.toMatch(/secret|hunter22/)
  })

  it('explains a missing API_URL', async () => {
    delete process.env.API_URL
    await expect(apiRequest('/x')).rejects.toThrow('API_URL is not set')
  })
})

describe('gateways', () => {
  it('returns the token and omits a blank workspace name', async () => {
    respond(201, { accessToken: 'jwt' })
    const input = { email: 'a@example.com', password: 'password123', workspaceName: '' }
    await expect(authGateway.register(input)).resolves.toBe('jwt')
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      email: 'a@example.com',
      password: 'password123',
    })
  })

  it('deletes with an escaped id', async () => {
    respond(204, null)
    await expect(websiteGateway.delete('t', '../x')).resolves.toBeUndefined()
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/websites/..%2Fx')
  })
})
