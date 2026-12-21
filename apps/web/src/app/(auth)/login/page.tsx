import type { Metadata } from 'next'
import { redirectIfSignedIn } from '@/app/_server/session'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { LoginForm } from '@/presentation/login-form'
import { logInAction } from '../actions'

export const metadata: Metadata = { title: 'Log in' }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  await redirectIfSignedIn()
  const { expired } = await searchParams

  return (
    <>
      {expired && (
        <Alert>
          <AlertDescription>Your session has expired. Please log in again.</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <h1 className="text-xl font-semibold">Log in</h1>
        </CardHeader>
        <CardContent>
          <LoginForm action={logInAction} />
        </CardContent>
      </Card>
    </>
  )
}
