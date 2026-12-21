import 'server-only'
import { redirect } from 'next/navigation'
import { ApiUnavailableError, UnauthorizedError } from '@/domain/errors'
import { workspaceGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'

export async function requireSession(): Promise<string> {
  const token = await cookieSessionStore.getToken()
  if (!token) redirect('/login')
  return token
}

/**
 * Runs a read for a page. Rendering cannot delete cookies, so a rejected
 * token is cleared by the /session/expired route handler.
 */
export async function readWithSession<T>(read: (token: string) => Promise<T>): Promise<T> {
  const token = await requireSession()
  try {
    return await read(token)
  } catch (error) {
    if (error instanceof UnauthorizedError) redirect('/session/expired')
    throw error
  }
}

/** Runs a mutation inside a Server Action, which can delete the cookie itself. */
export async function mutateWithSession<T>(mutate: (token: string) => Promise<T>): Promise<T> {
  const token = await requireSession()
  try {
    return await mutate(token)
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      await cookieSessionStore.end()
      redirect('/login?expired=1')
    }
    throw error
  }
}

/**
 * For the login and register pages. Confirms the session with the API: a
 * stale cookie must not redirect to the dashboard, or the two would loop.
 */
export async function redirectIfSignedIn(): Promise<void> {
  const token = await cookieSessionStore.getToken()
  if (!token) return
  try {
    await workspaceGateway.getMine(token)
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof ApiUnavailableError) return
    throw error
  }
  redirect('/dashboard')
}
