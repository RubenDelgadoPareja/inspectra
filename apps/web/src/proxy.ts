import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE } from '@/infrastructure/session-cookie'

/**
 * Optimistic check only: the API validates the token on every read and action.
 * Server Actions (POST) pass through, because a redirect would resend them to
 * a page that does not know them; they check the session themselves.
 */
export function proxy(request: NextRequest) {
  const isAction = request.method === 'POST'
  if (!isAction && !request.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return NextResponse.next()
}

export const config = { matcher: '/dashboard/:path*' }
