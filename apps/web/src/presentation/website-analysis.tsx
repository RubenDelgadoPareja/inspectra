'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { Analysis } from '@/domain/analysis'
import { statusCopy } from './analysis-copy'
import { FindingsList } from './findings-list'
import { useAnalysis, type StartAnalysisAction } from './use-analysis'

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
    <section aria-labelledby="security-heading" className="flex flex-col gap-4">
      <h2 id="security-heading" className="text-lg font-medium">
        Security
      </h2>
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
      {analysis?.status === 'completed' && <FindingsList findings={analysis.findings} />}
    </section>
  )
}

function startLabel(analysis: Analysis | null): string {
  if (!analysis) return 'Analyze website'
  return analysis.status === 'failed' ? 'Try again' : 'Analyze again'
}
