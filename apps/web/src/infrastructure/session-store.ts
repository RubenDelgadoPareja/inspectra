import 'server-only'
import { cookies } from 'next/headers'
import type { SessionStore } from '@/application/ports'
import { ApiUnavailableError } from '@/domain/errors'
import { SESSION_COOKIE } from './session-cookie'

export const cookieSessionStore: SessionStore = {
  async getToken() {
    return (await cookies()).get(SESSION_COOKIE)?.value || null
  },
  async start(token) {
    const expires = tokenExpiry(token)
    ;(await cookies()).set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      expires,
    })
  },
  async end() {
    ;(await cookies()).delete(SESSION_COOKIE)
  },
}

/**
 * Reads `exp` without verifying the signature. It only sets the cookie's
 * lifetime: the API verifies the token on every request.
 */
function tokenExpiry(token: string): Date {
  try {
    const payload = Buffer.from(token.split('.')[1], 'base64url').toString()
    const { exp } = JSON.parse(payload) as { exp?: unknown }
    if (typeof exp === 'number' && Number.isFinite(exp)) return new Date(exp * 1000)
  } catch {
    // handled below: the token itself must not end up in an error message
  }
  throw new ApiUnavailableError('The API returned a malformed access token')
}
