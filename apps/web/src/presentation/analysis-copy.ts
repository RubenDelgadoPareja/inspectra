import type { Analysis } from '@/domain/analysis'
import { formatDate } from './format-date'

const FAILURES: Record<string, string> = {
  unreachable:
    'We could not connect to the website. Check that the address is correct and the site is online.',
  timeout: 'The website took too long to respond.',
  blocked_address: 'This address points to a private network, so we cannot analyze it.',
  unsupported_port: 'We can only analyze websites on the standard ports (80 and 443).',
  too_many_redirects: 'The website redirects too many times.',
  queue_unavailable: 'We could not start the analysis. Please try again in a moment.',
  interrupted: 'The analysis was interrupted before it finished.',
}

export function failureCopy(reason: string | null): string {
  return FAILURES[reason ?? ''] ?? 'Something went wrong on our side during the analysis.'
}

/** One line describing the state, announced when it changes. */
export function statusCopy(analysis: Analysis | null): string {
  switch (analysis?.status) {
    case 'pending':
      return 'Your analysis is queued.'
    case 'running':
      return 'Analyzing the website. This usually takes a few seconds.'
    case 'completed':
      return `Analysis completed${analysis.completedAt ? ` on ${formatDate(analysis.completedAt)}` : ''}.`
    case 'failed':
      return `The analysis failed. ${failureCopy(analysis.failureReason)}`
    default:
      return 'This website has not been analyzed yet.'
  }
}
