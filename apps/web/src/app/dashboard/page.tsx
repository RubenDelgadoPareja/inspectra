import type { Metadata } from 'next'
import { readWithSession } from '@/app/_server/session'
import { loadDashboard } from '@/application/websites'
import { websiteGateway, workspaceGateway } from '@/infrastructure/gateways'
import { AddWebsiteForm } from '@/presentation/add-website-form'
import { WEBSITES_HEADING_ID } from '@/presentation/headings'
import { WebsiteList } from '@/presentation/website-list'
import { addWebsiteAction, deleteWebsiteAction } from './actions'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const { workspace, websites } = await readWithSession((token) =>
    loadDashboard({ workspaces: workspaceGateway, websites: websiteGateway }, token),
  )

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{workspace.name}</h1>
      <section aria-labelledby="add-website-heading" className="flex flex-col gap-4">
        <h2 id="add-website-heading" className="text-lg font-medium">
          Add a website
        </h2>
        <AddWebsiteForm action={addWebsiteAction} />
      </section>
      <section aria-labelledby={WEBSITES_HEADING_ID} className="flex flex-col gap-4">
        <h2 id={WEBSITES_HEADING_ID} tabIndex={-1} className="text-lg font-medium outline-none">
          Websites
        </h2>
        <WebsiteList websites={websites} deleteAction={deleteWebsiteAction} />
      </section>
    </div>
  )
}
