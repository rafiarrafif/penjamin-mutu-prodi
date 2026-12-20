import { useEffect, useState } from 'react'

export function useIsMobile(maxWidth = 767): boolean {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = `(max-width: ${maxWidth}px)`
    const mql = window.matchMedia(query)
    const update = () => setIsMobile(mql.matches)
    update()

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', update)
      return () => mql.removeEventListener('change', update)
    }
    if (typeof mql.addListener === 'function') {
      mql.addListener(update)
      return () => mql.removeListener(update)
    }
    return undefined
  }, [maxWidth])

  return isMobile
}
