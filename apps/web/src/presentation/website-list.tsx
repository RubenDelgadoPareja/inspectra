import Link from 'next/link'
import type { Website } from '@/domain/workspace'
import { formatDate } from './format-date'
import { DeleteWebsiteButton, type DeleteWebsiteAction } from './delete-website-button'

interface WebsiteListProps {
  websites: Website[]
  deleteAction: DeleteWebsiteAction
}

export function WebsiteList({ websites, deleteAction }: WebsiteListProps) {
  if (websites.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">No websites yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Add your first website above to start monitoring it.
        </p>
      </div>
    )
  }

  return (
    <ul className="divide-y rounded-xl border">
      {websites.map((website) => {
        const title = website.name ?? website.url
        return (
          <li key={website.id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <h3 className="font-medium wrap-anywhere">
                <Link
                  href={`/dashboard/websites/${website.id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {title}
                </Link>
              </h3>
              {website.name && (
                <p className="text-sm wrap-anywhere text-muted-foreground">{website.url}</p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {website.lastAnalysisAt
                  ? `Last analyzed ${formatDate(website.lastAnalysisAt)}`
                  : 'Not analyzed yet'}
              </p>
            </div>
            <DeleteWebsiteButton id={website.id} title={title} action={deleteAction} />
          </li>
        )
      })}
    </ul>
  )
}
