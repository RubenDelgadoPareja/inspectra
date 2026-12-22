import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Analysis, Finding } from '@/domain/analysis'
import { WebsiteAnalysis } from './website-analysis'

const finding: Finding = {
  module: 'security',
  key: 'missing-csp',
  severity: 'critical',
  title: 'No CSP',
  description: 'Missing header',
  impact: 'Scripts can run',
  recommendation: 'Define a policy',
  referenceUrl: 'https://developer.mozilla.org/csp',
  evidence: '<img src=x onerror=alert(1)>',
}
const make = (overrides: Partial<Analysis> = {}): Analysis => ({
  id: 'a1',
  status: 'completed',
  failureReason: null,
  finalUrl: 'https://example.com/',
  statusCode: 200,
  completedAt: '2026-12-01T10:00:00.000Z',
  modules: ['security', 'seo'],
  findings: [],
  ...overrides,
})
const show = (analysis: Analysis | null, startAction = jest.fn().mockResolvedValue({})) => {
  render(
    <WebsiteAnalysis initialAnalysis={analysis} analysisUrl="/latest" startAction={startAction} />,
  )
  return { startAction }
}

it('offers the first analysis', async () => {
  const { startAction } = show(null)
  expect(screen.getByRole('status')).toHaveTextContent('has not been analyzed yet')
  await userEvent.click(screen.getByRole('button', { name: 'Analyze website' }))
  expect(startAction).toHaveBeenCalledTimes(1)
})

it('shows why it could not start', async () => {
  show(null, jest.fn().mockResolvedValue({ error: 'Please try again.' }))
  await userEvent.click(screen.getByRole('button', { name: 'Analyze website' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.')
})

it('blocks the button while active and keeps its focus', async () => {
  const { startAction } = show(make({ status: 'running' }))
  const button = screen.getByRole('button', { name: 'Analyzing…' })
  expect(button).toHaveAttribute('aria-disabled', 'true')
  await userEvent.click(button)
  expect(startAction).not.toHaveBeenCalled()
  expect(button).toHaveFocus()
})

it('follows a started analysis, pauses when hidden, and stops at the end', async () => {
  jest.useFakeTimers()
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const respond = (analysis: Analysis) => ({ ok: true, status: 200, json: async () => analysis })
  const fetchMock = jest.fn().mockResolvedValue(respond(make({ status: 'running' })))
  global.fetch = fetchMock
  const tick = () => act(() => jest.advanceTimersByTimeAsync(2_000))

  show(null, jest.fn().mockResolvedValue({ analysis: make({ status: 'pending' }) }))
  await act(async () => screen.getByRole('button').click())
  expect(screen.getByRole('status')).toHaveTextContent('queued')
  await tick()
  expect(screen.getByRole('status')).toHaveTextContent('Analyzing the website')

  hidden.mockReturnValue(true)
  await tick()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  hidden.mockReturnValue(false)

  fetchMock.mockRejectedValueOnce(new TypeError('offline'))
  await tick()
  fetchMock.mockResolvedValue(respond(make({ findings: [finding] })))
  await tick()
  expect(screen.getByRole('status')).toHaveTextContent('Analysis completed on Dec 1, 2026.')
  expect(screen.getByText('No CSP')).toBeInTheDocument()

  await tick()
  expect(fetchMock).toHaveBeenCalledTimes(3)
  hidden.mockRestore()
  jest.useRealTimers()
})

it('ignores a response older than the one shown', async () => {
  jest.useFakeTimers()
  const answers: ((analysis: Analysis) => void)[] = []
  global.fetch = jest.fn(
    () =>
      new Promise((resolve) => {
        answers.push((a) => resolve({ ok: true, status: 200, json: async () => a } as Response))
      }),
  ) as typeof fetch

  show(make({ status: 'pending' }))
  await act(() => jest.advanceTimersByTimeAsync(4_000))
  await act(async () => answers[1](make({ id: 'a2', status: 'running' })))
  await act(async () => answers[0](make()))
  expect(screen.getByRole('status')).toHaveTextContent('Analyzing the website')
  jest.useRealTimers()
})

it.each([
  ['blocked_address', /private network/],
  ['something_new', /went wrong on our side/],
])('explains the failure %s', (failureReason, copy) => {
  show(make({ status: 'failed', failureReason }))
  expect(screen.getByRole('status')).toHaveTextContent(copy)
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
})

it('lists findings with counts, details and evidence as plain text', async () => {
  show(make({ findings: [finding, { ...finding, key: 'x', severity: 'info', title: 'Minor' }] }))
  const counts = screen.getByRole('list', { name: 'security findings by severity' })
  expect(
    within(counts)
      .getAllByRole('listitem')
      .map((li) => li.textContent),
  ).toEqual(['Critical: 1', 'Warning: 0', 'Info: 1'])

  await userEvent.click(screen.getByText('No CSP'))
  const details = screen.getByText('No CSP').closest('details')!
  expect(details).toHaveAttribute('open')
  for (const text of ['Missing header', 'Scripts can run', 'Define a policy', finding.evidence!]) {
    expect(within(details).getByText(text)).toBeInTheDocument()
  }
  expect(document.querySelector('img')).toBeNull()
  expect(within(details).getByRole('link', { name: /Learn more about: No CSP/ })).toHaveAttribute(
    'href',
    finding.referenceUrl,
  )
})

it('groups the findings by module', () => {
  show(make({ findings: [finding, { ...finding, module: 'seo', key: 'h1', title: 'No H1' }] }))
  const security = screen.getByRole('region', { name: 'Security' })
  const seo = screen.getByRole('region', { name: 'SEO' })
  expect(within(security).getByText('No CSP')).toBeInTheDocument()
  expect(within(security).queryByText('No H1')).toBeNull()
  expect(within(seo).getByText('No H1')).toBeInTheDocument()
})

it('celebrates a clean result', () => {
  show(make())
  expect(screen.getByText('No security issues found')).toBeInTheDocument()
  expect(screen.getByText('No SEO issues found')).toBeInTheDocument()
})

it('does not call a module clean when it was not covered', () => {
  show(make({ modules: ['security'] }))
  const seo = screen.getByRole('region', { name: 'SEO' })
  expect(within(seo).getByText(/did not cover SEO/)).toBeInTheDocument()
  expect(within(seo).queryByText('No SEO issues found')).toBeNull()
})
