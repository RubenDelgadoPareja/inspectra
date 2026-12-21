import { redirect } from 'next/navigation'
import { cookieSessionStore } from '@/infrastructure/session-store'

export default async function Home() {
  redirect((await cookieSessionStore.getToken()) ? '/dashboard' : '/login')
}
