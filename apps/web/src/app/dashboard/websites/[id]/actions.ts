'use server'

import { unstable_rethrow } from 'next/navigation'
import { mutateWithSession } from '@/app/_server/session'
import { startAnalysis } from '@/application/analyses'
import type { Analysis } from '@/domain/analysis'
import { analysisGateway } from '@/infrastructure/gateways'
import { errorCopy } from '@/presentation/error-copy'

export async function startAnalysisAction(
  websiteId: string,
): Promise<{ analysis?: Analysis | null; error?: string }> {
  try {
    const analysis = await mutateWithSession((token) =>
      startAnalysis({ analyses: analysisGateway }, token, String(websiteId)),
    )
    return { analysis }
  } catch (error) {
    unstable_rethrow(error)
    return { error: errorCopy(error) }
  }
}
