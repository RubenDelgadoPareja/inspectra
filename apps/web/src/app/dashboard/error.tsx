'use client'

import { Button } from '@/components/ui/button'

export default function DashboardError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">We could not load your websites</h1>
      <p className="text-muted-foreground">
        Something went wrong on our side. Please try again in a moment.
      </p>
      <Button size="lg" onClick={unstable_retry}>
        Try again
      </Button>
    </div>
  )
}
