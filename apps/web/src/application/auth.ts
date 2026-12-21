import type { AuthGateway, Credentials, Registration, SessionStore } from './ports'

interface AuthDeps {
  auth: AuthGateway
  sessions: SessionStore
}

export async function register(deps: AuthDeps, input: Registration): Promise<void> {
  await deps.sessions.start(await deps.auth.register(input))
}

export async function logIn(deps: AuthDeps, input: Credentials): Promise<void> {
  await deps.sessions.start(await deps.auth.logIn(input))
}
