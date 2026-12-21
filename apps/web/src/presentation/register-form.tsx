'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { FormAction, RegisterField } from './form-state'
import { FormField } from './form-field'

export function RegisterForm({ action }: { action: FormAction<RegisterField> }) {
  const [state, submit, pending] = useActionState(action, {})
  const emailError = state.fieldErrors?.email

  return (
    <form action={submit} className="flex flex-col gap-4">
      {state.message && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <FormField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={
          emailError && (
            <>
              {emailError}{' '}
              <Link href="/login" className="underline underline-offset-4">
                Log in instead
              </Link>
            </>
          )
        }
        required
      />
      <FormField
        id="password"
        name="password"
        type="password"
        label="Password"
        hint="At least 8 characters."
        autoComplete="new-password"
        minLength={8}
        maxLength={100}
        required
      />
      <FormField
        id="workspaceName"
        name="workspaceName"
        label="Workspace name (optional)"
        hint="Your agency or company. You can leave it blank."
        autoComplete="organization"
        defaultValue={state.values?.workspaceName}
        maxLength={100}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? 'Creating account…' : 'Create account'}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  )
}
