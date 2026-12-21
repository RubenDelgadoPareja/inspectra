import type { Metadata } from 'next'
import { redirectIfSignedIn } from '@/app/_server/session'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { RegisterForm } from '@/presentation/register-form'
import { registerAction } from '../actions'

export const metadata: Metadata = { title: 'Create account' }

export default async function RegisterPage() {
  await redirectIfSignedIn()

  return (
    <Card>
      <CardHeader>
        <h1 className="text-xl font-semibold">Create your account</h1>
      </CardHeader>
      <CardContent>
        <RegisterForm action={registerAction} />
      </CardContent>
    </Card>
  )
}
