import Link from 'next/link'

export default function WebsiteNotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Website not found</h1>
      <p className="text-muted-foreground">It may have been deleted.</p>
      <Link href="/dashboard" className="underline underline-offset-4">
        Go to your websites
      </Link>
    </div>
  )
}
