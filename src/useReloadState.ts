import { useLayoutEffect, useState, type Dispatch, type SetStateAction } from 'react'

// sessionStorage survives reloads in this tab. Unmounted screens are removed so
// returning to a screen normally still uses its usual initial state.
export function useReloadState<T>(key: string | null, initial: T | (() => T), restore = true): [T, Dispatch<SetStateAction<T>>] {
  const storageKey = key === null ? null : `ryuryu-view-v1:${window.location.pathname}:${key}`
  const [value, setValue] = useState<T>(() => {
    if (storageKey && restore) {
      try {
        const raw = sessionStorage.getItem(storageKey)
        if (raw !== null) return JSON.parse(raw) as T
      } catch { /* Storage restrictions or damaged data must not prevent play. */ }
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })
  useLayoutEffect(() => {
    if (!storageKey) return
    try { sessionStorage.setItem(storageKey, JSON.stringify(value)) } catch { /* Best effort. */ }
  }, [storageKey, value])
  useLayoutEffect(() => () => {
    if (!storageKey) return
    try { sessionStorage.removeItem(storageKey) } catch { /* Best effort. */ }
  }, [storageKey])
  return [value, setValue]
}
