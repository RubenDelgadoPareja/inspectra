'use client'

import { Trash2 } from 'lucide-react'
import { useRef, useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { WEBSITES_HEADING_ID } from './headings'

export type DeleteWebsiteAction = (id: string) => Promise<{ error?: string }>

interface DeleteWebsiteButtonProps {
  id: string
  title: string
  action: DeleteWebsiteAction
}

export function DeleteWebsiteButton({ id, title, action }: DeleteWebsiteButtonProps) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()
  const deleted = useRef(false)

  function handleOpenChange(next: boolean) {
    if (pending) return
    setError(undefined)
    setOpen(next)
  }

  function handleDelete() {
    setError(undefined)
    startTransition(async () => {
      const result = await action(id)
      if (result.error) {
        setError(result.error)
      } else {
        deleted.current = true
        setOpen(false)
      }
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={`Delete ${title}`}>
          <Trash2 aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (!deleted.current) return
          event.preventDefault()
          document.getElementById(WEBSITES_HEADING_ID)?.focus()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this website?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {title} will be permanently deleted. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          {/* Solid background: the tinted destructive variant misses AA contrast */}
          <Button
            className="bg-destructive text-white hover:brightness-90"
            onClick={handleDelete}
            disabled={pending}
          >
            {pending ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
