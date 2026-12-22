import 'server-only'
import {
  AnalysisAlreadyActiveError,
  ApiUnavailableError,
  EmailTakenError,
  InvalidCredentialsError,
  InvalidWebsiteUrlError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@/domain/errors'

const TIMEOUT_MS = 10_000

interface ApiRequest {
  method?: 'GET' | 'POST' | 'DELETE'
  token?: string
  body?: unknown
}

/**
 * Calls the API and turns every failure into a domain error. Error messages
 * only carry the method, path and status: they reach the server logs, so they
 * must never include tokens or request bodies.
 */
export async function apiRequest<T>(
  path: string,
  { method = 'GET', token, body }: ApiRequest = {},
): Promise<T> {
  const url = `${apiBaseUrl()}/api${path}`
  const label = `${method} ${path}`

  let response: Response
  let text: string
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token !== undefined && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    text = await response.text()
  } catch {
    throw new ApiUnavailableError(`${label} could not reach the API`)
  }

  if (response.status === 204) return undefined as T

  const payload = parseJson(text)
  if (!response.ok) throw toDomainError(response.status, payload, label)
  if (payload === undefined) throw new ApiUnavailableError(`${label} returned invalid JSON`)
  return payload as T
}

function apiBaseUrl(): string {
  const url = process.env.API_URL
  if (!url) {
    throw new Error('API_URL is not set. Copy apps/web/.env.example to apps/web/.env.local')
  }
  return url.replace(/\/$/, '')
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function toDomainError(status: number, payload: unknown, label: string): Error {
  const { error, message } = (payload ?? {}) as { error?: unknown; message?: unknown }
  const messages = (Array.isArray(message) ? message : [message]).filter(
    (item): item is string => typeof item === 'string',
  )

  switch (status) {
    case 400:
      return error === 'InvalidUrlError'
        ? new InvalidWebsiteUrlError((messages[0] ?? '').replace(/^Invalid URL: /, ''))
        : new ValidationError(messages)
    case 401:
      return error === 'InvalidCredentialsError'
        ? new InvalidCredentialsError()
        : new UnauthorizedError()
    case 404:
      return new NotFoundError()
    case 409:
      return error === 'AnalysisAlreadyActiveError'
        ? new AnalysisAlreadyActiveError()
        : new EmailTakenError()
    default:
      return new ApiUnavailableError(`${label} answered ${status}`)
  }
}
