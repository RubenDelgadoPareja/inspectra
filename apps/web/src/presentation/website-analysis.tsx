'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { Analysis, AnalysisModule } from '@/domain/analysis'
import { statusCopy } from './analysis-copy'
import { FindingsList } from './findings-list'
import { useAnalysis, type StartAnalysisAction } from './use-analysis'

const MODULES: { id: AnalysisModule; heading: string; topic: string }[] = [
  { id: 'security', heading: 'Security', topic: 'security' },
  { id: 'seo', heading: 'SEO', topic: 'SEO' },
]

interface WebsiteAnalysisProps {
  initialAnalysis: Analysis | null
  /** Returns the latest analysis as JSON */
  analysisUrl: string
  startAction: StartAnalysisAction
}

export function WebsiteAnalysis({
  initialAnalysis,
  analysisUrl,
  startAction,
}: WebsiteAnalysisProps) {
  const { analysis, error, busy, start } = useAnalysis(initialAnalysis, analysisUrl, startAction)

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-muted-foreground">
        {statusCopy(analysis)}
      </p>
      {analysis?.status === 'completed' && analysis.finalUrl && (
        <p className="text-sm wrap-anywhere text-muted-foreground">
          Analyzed {analysis.finalUrl} (HTTP status {analysis.statusCode})
        </p>
      )}
      {/* aria-disabled instead of disabled, so the button keeps the focus */}
      <Button
        size="lg"
        aria-disabled={busy}
        className="self-start aria-disabled:opacity-50"
        onClick={start}
      >
        {busy ? 'Analyzing…' : startLabel(analysis)}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {analysis?.status === 'completed' &&
        MODULES.map(({ id, heading, topic }) => (
          <section key={id} aria-labelledby={`${id}-heading`} className="mt-4 flex flex-col gap-4">
            <h2 id={`${id}-heading`} className="text-lg font-medium">
              {heading}
            </h2>
            {analysis.modules.includes(id) ? (
              <FindingsList
                findings={analysis.findings.filter((finding) => finding.module === id)}
                topic={topic}
              />
            ) : (
              <p className="text-muted-foreground">
                This analysis did not cover {topic}. Analyze the website again to check it.
              </p>
            )}
          </section>
        ))}
    </div>
  )
}

function startLabel(analysis: Analysis | null): string {
  if (!analysis) return 'Analyze website'
  return analysis.status === 'failed' ? 'Try again' : 'Analyze again'
}
