export type AnalysisStatus = 'pending' | 'running' | 'completed' | 'failed'
export type FindingSeverity = 'critical' | 'warning' | 'info'

export interface Finding {
  key: string
  severity: FindingSeverity
  title: string
  description: string
  impact: string
  recommendation: string
  referenceUrl: string
  /** Text sent by the analyzed site: only ever render it as plain text */
  evidence: string | null
}

export interface Analysis {
  id: string
  status: AnalysisStatus
  failureReason: string | null
  finalUrl: string | null
  statusCode: number | null
  /** ISO 8601 */
  completedAt: string | null
  /** Most severe first */
  findings: Finding[]
}

export function isActive(analysis: Analysis | null): boolean {
  return analysis?.status === 'pending' || analysis?.status === 'running'
}
