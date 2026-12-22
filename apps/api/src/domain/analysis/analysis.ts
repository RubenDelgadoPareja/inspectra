export type AnalysisStatus = 'pending' | 'running' | 'completed' | 'failed';

export type AnalysisFailureReason =
  | 'unreachable'
  | 'timeout'
  | 'blocked_address'
  | 'unsupported_port'
  | 'too_many_redirects'
  | 'queue_unavailable'
  | 'interrupted'
  | 'internal_error';

export type FindingModule = 'seo' | 'performance' | 'security';
export type FindingSeverity = 'critical' | 'warning' | 'info';

export interface Finding {
  readonly module: FindingModule;
  readonly key: string;
  readonly severity: FindingSeverity;
  readonly title: string;
  readonly description: string;
  readonly impact: string;
  readonly recommendation: string;
  readonly referenceUrl: string;
  /** What was observed. Comes from the analyzed site: untrusted text. */
  readonly evidence: string | null;
}

export interface Analysis {
  readonly id: string;
  readonly websiteId: string;
  readonly status: AnalysisStatus;
  readonly failureReason: AnalysisFailureReason | null;
  readonly finalUrl: string | null;
  readonly statusCode: number | null;
  readonly createdAt: Date;
  readonly startedAt: Date | null;
  /** When it ended, either completed or failed */
  readonly completedAt: Date | null;
  /** Those it covered. Empty until it completes. */
  readonly modules: readonly FindingModule[];
  readonly findings: readonly Finding[];
}

export interface AnalysisResult {
  readonly finalUrl: string;
  readonly statusCode: number;
  readonly modules: readonly FindingModule[];
  readonly findings: readonly Finding[];
}

const SEVERITY_ORDER: Record<FindingSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/** Most severe first; alphabetical by key within a severity. */
export function sortFindings(findings: readonly Finding[]): Finding[] {
  return [...findings].sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      a.key.localeCompare(b.key),
  );
}
