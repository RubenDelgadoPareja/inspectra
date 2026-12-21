/** @jest-environment node */
import { cookies } from 'next/headers'
import { cookieSessionStore } from './session-store'

jest.mock('next/headers', () => ({ cookies: jest.fn() }))

const jar = { get: jest.fn(), set: jest.fn(), delete: jest.fn() }
const jwt = (payload: object) =>
  `h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(cookies).mockResolvedValue(jar as never)
})
afterEach(() => jest.restoreAllMocks())

describe('cookieSessionStore', () => {
  it('stores the token in an httpOnly cookie that expires with it', async () => {
    const token = jwt({ exp: 1_900_000_000 })
    await cookieSessionStore.start(token)
    expect(jar.set).toHaveBeenCalledWith('inspectra_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      expires: new Date(1_900_000_000_000),
    })
  })

  it('marks the cookie as secure in production', async () => {
    jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' })
    await cookieSessionStore.start(jwt({ exp: 1_900_000_000 }))
    expect(jar.set.mock.calls[0][2]).toMatchObject({ secure: true })
  })

  it.each(['garbage', 'a.b.c', jwt({}), jwt({ exp: 'soon' })])(
    'does not start a session with a malformed token (%s)',
    async (token) => {
      await expect(cookieSessionStore.start(token)).rejects.toThrow('malformed access token')
      expect(jar.set).not.toHaveBeenCalled()
    },
  )

  it('reads and ends the session', async () => {
    jar.get.mockReturnValue({ value: 'jwt' })
    await expect(cookieSessionStore.getToken()).resolves.toBe('jwt')
    await cookieSessionStore.end()
    expect(jar.delete).toHaveBeenCalledWith('inspectra_session')
  })
})
