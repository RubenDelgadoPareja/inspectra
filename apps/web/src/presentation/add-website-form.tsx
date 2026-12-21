'use client'

import { useActionState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { FormAction, WebsiteField } from './form-state'
import { FormField } from './form-field'

export function AddWebsiteForm({ action }: { action: FormAction<WebsiteField> }) {
  const [state, submit, pending] = useActionState(action, {})

  return (
    <form action={submit} className="flex flex-col gap-4">
      {state.message && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* type="text": the API accepts URLs without a scheme, type="url" does not */}
        <FormField
          id="url"
          name="url"
          label="URL"
          placeholder="example.com"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          defaultValue={state.values?.url}
          error={state.fieldErrors?.url}
          required
        />
        <FormField
          id="name"
          name="name"
          label="Name (optional)"
          autoComplete="off"
          defaultValue={state.values?.name}
          maxLength={200}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Adding…' : 'Add website'}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {!pending && state.success}
        </p>
      </div>
    </form>
  )
}
