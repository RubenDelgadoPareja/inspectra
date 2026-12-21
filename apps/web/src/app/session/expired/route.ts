import { redirect } from 'next/navigation'
import { cookieSessionStore } from '@/infrastructure/session-store'

export async function GET() {
  await cookieSessionStore.end()
  redirect('/login?expired=1')
}
