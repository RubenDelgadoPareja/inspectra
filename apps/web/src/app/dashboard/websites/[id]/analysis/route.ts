import { NotFoundError, UnauthorizedError, ValidationError } from '@/domain/errors'
import { analysisGateway } from '@/infrastructure/gateways'
import { cookieSessionStore } from '@/infrastructure/session-store'

/** Polled by the website page while an analysis is active. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/dashboard/websites/[id]/analysis'>,
) {
  const token = await cookieSessionStore.getToken()
  if (!token) return new Response(null, { status: 401 })
  try {
    const { id } = await params
    return Response.json(await analysisGateway.latest(token, id))
  } catch (error) {
    if (error instanceof UnauthorizedError) return new Response(null, { status: 401 })
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return new Response(null, { status: 404 })
    }
    console.error(error)
    return new Response(null, { status: 502 })
  }
}
