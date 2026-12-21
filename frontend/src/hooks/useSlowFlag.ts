import { useEffect, useState } from 'react'

// True once `active` has stayed true for `delayMs`; used to explain cold starts.
export function useSlowFlag(active: boolean, delayMs = 3000) {
  const [elapsed, setElapsed] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setElapsed(true), delayMs)
    return () => {
      clearTimeout(timer)
      setElapsed(false)
    }
  }, [active, delayMs])
  return active && elapsed
}
