import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { readWithSession } from '@/app/_server/session'
import { loadWebsite } from '@/application/analyses'
import { NotFoundError, ValidationError } from '@/domain/errors'
import { analysisGateway, websiteGateway } from '@/infrastructure/gateways'
import { WebsiteAnalysis } from '@/presentation/website-analysis'
import { startAnalysisAction } from './actions'

export const metadata: Metadata = { title: 'Website' }

export default async function WebsitePage({ params }: PageProps<'/dashboard/websites/[id]'>) {
  const { id } = await params
  const { website, analysis } = await readWithSession((token) =>
    loadWebsite({ websites: websiteGateway, analyses: analysisGateway }, token, id),
  ).catch((error: unknown) => {
    // The API answers 400 when the id is not a UUID
    if (error instanceof NotFoundError || error instanceof ValidationError) notFound()
    throw error
  })

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/dashboard"
        className="self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        ← All websites
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
          {website.name ?? website.url}
        </h1>
        {website.name && <p className="wrap-anywhere text-muted-foreground">{website.url}</p>}
      </div>
      <WebsiteAnalysis
        initialAnalysis={analysis}
        analysisUrl={`/dashboard/websites/${website.id}/analysis`}
        startAction={startAnalysisAction.bind(null, website.id)}
      />
    </div>
  )
}
