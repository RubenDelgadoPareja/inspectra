import type { Finding, FindingSeverity } from '@/domain/analysis'
import { cn } from '@/lib/utils'

const SEVERITIES: { id: FindingSeverity; label: string; className: string }[] = [
  { id: 'critical', label: 'Critical', className: 'border-red-200 bg-red-50 text-red-800' },
  { id: 'warning', label: 'Warning', className: 'border-amber-200 bg-amber-50 text-amber-900' },
  { id: 'info', label: 'Info', className: 'border-sky-200 bg-sky-50 text-sky-900' },
]

/** `topic` names what was checked, such as "SEO". */
export function FindingsList({ findings, topic }: { findings: Finding[]; topic: string }) {
  if (findings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">No {topic} issues found</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The website passed every check of this kind.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul aria-label={`${topic} findings by severity`} className="flex flex-wrap gap-2">
        {SEVERITIES.map(({ id, label }) => (
          <li key={id}>
            <SeverityBadge severity={id}>
              {label}: {findings.filter((finding) => finding.severity === id).length}
            </SeverityBadge>
          </li>
        ))}
      </ul>
      <ul className="divide-y rounded-xl border">
        {findings.map((finding) => (
          <li key={finding.key}>
            <details className="group">
              <summary className="flex cursor-pointer items-center gap-3 rounded-xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <SeverityBadge severity={finding.severity} />
                <span className="font-medium">{finding.title}</span>
              </summary>
              <FindingDetails finding={finding} />
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}

function FindingDetails({ finding }: { finding: Finding }) {
  return (
    <div className="flex flex-col gap-4 px-4 pt-2 pb-4 text-sm">
      <dl className="flex flex-col gap-4 [&_dd]:text-muted-foreground [&_dt]:font-medium">
        <div>
          <dt>What we found</dt>
          <dd>{finding.description}</dd>
        </div>
        {finding.evidence && (
          <div>
            <dt>Evidence</dt>
            <dd>
              <code className="wrap-anywhere">{finding.evidence}</code>
            </dd>
          </div>
        )}
        <div>
          <dt>Why it matters</dt>
          <dd>{finding.impact}</dd>
        </div>
        <div>
          <dt>How to fix it</dt>
          <dd>{finding.recommendation}</dd>
        </div>
      </dl>
      <a
        href={finding.referenceUrl}
        target="_blank"
        rel="noreferrer"
        className="self-start underline underline-offset-4"
      >
        Learn more<span className="sr-only"> about: {finding.title} (opens in a new tab)</span>
      </a>
    </div>
  )
}

function SeverityBadge({
  severity,
  children,
}: {
  severity: FindingSeverity
  children?: React.ReactNode
}) {
  const { label, className } = SEVERITIES.find(({ id }) => id === severity)!
  return (
    <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium', className)}>
      {children ?? label}
    </span>
  )
}
