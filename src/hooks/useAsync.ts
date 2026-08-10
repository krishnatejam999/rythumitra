import { useCallback, useEffect, useRef, useState } from 'react'

/** Loads async data on mount / when deps change, with loading + error states. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): {
  data: T | null
  loading: boolean
  error: boolean
  reload: () => void
} {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const fnRef = useRef(fn)
  fnRef.current = fn

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(false)
    fnRef
      .current()
      .then((d) => {
        if (mounted) {
          setData(d)
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError(true)
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps])

  const reload = useCallback(() => setTick((v) => v + 1), [])
  return { data, loading, error, reload }
}
