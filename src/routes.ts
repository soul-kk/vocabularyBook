import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { normalize } from './model'

export const homePath = '/'

export function wordPath(spelling: string) {
  const key = normalize(spelling)
  // Dot segments are special even when percent-encoded. Tildes escape them without aliases.
  const escaped = key === '.' || key === '..' || key.startsWith('~') ? `~${key}` : key
  return `/${encodeURIComponent(escaped)}`
}

export function wordKey(pathname: string) {
  const match = /^\/([^/]+)\/?$/.exec(pathname)
  if (!match) return null
  try {
    const key = decodeURIComponent(match[1])
    return normalize(key.startsWith('~') ? key.slice(1) : key) || null
  } catch {
    return null
  }
}

export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const restore = () => setPath(window.location.pathname)
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  const navigate = useCallback((next: string, replace = false) => {
    if (window.location.pathname === next) return
    if (replace) window.history.replaceState(null, '', next)
    else window.history.pushState(null, '', next)
    setPath(window.location.pathname)
  }, [])
  return { path, navigate }
}

export function followLink(e: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  navigate()
}
