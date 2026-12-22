import type { Analysis } from '@/domain/analysis'
import { AnalysisAlreadyActiveError } from '@/domain/errors'
import type { Website } from '@/domain/workspace'
import type { AnalysisGateway, WebsiteGateway } from './ports'

export interface WebsiteDetails {
  website: Website
  analysis: Analysis | null
}

export async function loadWebsite(
  deps: { websites: WebsiteGateway; analyses: AnalysisGateway },
  token: string,
  websiteId: string,
): Promise<WebsiteDetails> {
  const [website, analysis] = await Promise.all([
    deps.websites.get(token, websiteId),
    deps.analyses.latest(token, websiteId),
  ])
  return { website, analysis }
}

/**
 * Returns the analysis to follow. One that was already started, for example in another tab,
 * is just followed.
 */
export async function startAnalysis(
  deps: { analyses: AnalysisGateway },
  token: string,
  websiteId: string,
): Promise<Analysis | null> {
  try {
    return await deps.analyses.start(token, websiteId)
  } catch (error) {
    if (!(error instanceof AnalysisAlreadyActiveError)) throw error
    return deps.analyses.latest(token, websiteId)
  }
}
