import { useCallback, useSyncExternalStore } from 'react'

/** Retorna true enquanto a media query CSS for verdadeira (ex.: '(max-width: 767px)'). */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (callback) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', callback)
      return () => mq.removeEventListener('change', callback)
    },
    [query],
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
