/** @jest-environment node */
import { mutateWithSession } from '@/app/_server/session'
import type { Analysis } from '@/domain/analysis'
import { AnalysisAlreadyActiveError, ApiUnavailableError } from '@/domain/errors'
import { analysisGateway } from '@/infrastructure/gateways'
import { errorCopy } from '@/presentation/error-copy'
import { startAnalysisAction } from './actions'

jest.mock('@/app/_server/session', () => ({ mutateWithSession: jest.fn() }))
jest.mock('@/infrastructure/gateways', () => ({
  analysisGateway: { start: jest.fn(), latest: jest.fn() },
}))

const analysis = { id: 'a1', status: 'pending' } as Analysis

beforeEach(() => {
  jest.mocked(mutateWithSession).mockImplementation((run) => run('jwt'))
  jest.mocked(analysisGateway.start).mockResolvedValue(analysis)
  jest.mocked(analysisGateway.latest).mockResolvedValue(analysis)
})

it('starts the analysis and returns it', async () => {
  await expect(startAnalysisAction('s1')).resolves.toEqual({ analysis })
  expect(analysisGateway.start).toHaveBeenCalledWith('jwt', 's1')
})

it('follows one that is already active', async () => {
  jest.mocked(analysisGateway.start).mockRejectedValue(new AnalysisAlreadyActiveError())
  await expect(startAnalysisAction('s1')).resolves.toEqual({ analysis })
})

it('returns a readable error', async () => {
  const error = new ApiUnavailableError('down')
  jest.mocked(analysisGateway.start).mockRejectedValue(error)
  await expect(startAnalysisAction('s1')).resolves.toEqual({ error: errorCopy(error) })
})
