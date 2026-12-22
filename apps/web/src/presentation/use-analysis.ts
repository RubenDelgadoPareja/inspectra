import { useEffect, useState, useTransition } from 'react'
import { isActive, type Analysis } from '@/domain/analysis'

const INTERVAL_MS = 2_000

export type StartAnalysisAction = () => Promise<{ analysis?: Analysis | null; error?: string }>

/**
 * Starts an analysis and follows it until it ends. Results are kept in state
 * instead of using router.refresh(): with Next.js 16.2 the refreshed page
 * arrived but was not always rendered.
 */
export function useAnalysis(initial: Analysis | null, url: string, action: StartAnalysisAction) {
  const [analysis, setAnalysis] = useState(initial)
  const [error, setError] = useState<string>()
  const [starting, startTransition] = useTransition()
  const active = isActive(analysis)

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let sent = 0
    let shown = 0

    const poll = async () => {
      if (document.hidden) return
      const order = ++sent
      try {
        const response = await fetch(url, { cache: 'no-store', signal: controller.signal })
        if (response.redirected || response.status === 401) {
          window.location.assign('/session/expired')
        } else if (response.status === 404) {
          window.location.reload() // deleted meanwhile: shows the not-found page
        } else if (response.ok) {
          const next = (await response.json()) as Analysis | null
          // Slow responses can arrive after a newer one
          if (controller.signal.aborted || order < shown) return
          shown = order
          setAnalysis(next)
        }
      } catch {
        // Temporary failure or unmounted: the next tick tries again
      }
    }

    const timer = setInterval(poll, INTERVAL_MS)
    document.addEventListener('visibilitychange', poll)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [active, url])

  function start() {
    if (starting || active) return
    setError(undefined)
    startTransition(async () => {
      const result = await action()
      if (result.error) setError(result.error)
      else setAnalysis(result.analysis ?? null)
    })
  }

  return { analysis, error, busy: starting || active, start }
}
