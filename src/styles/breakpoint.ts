import { useSyncExternalStore } from 'react'
import breakpoint from './breakpoint.module.scss'

function matchDesktopWidth(): MediaQueryList {
  const desktopWidth = breakpoint['desktopWidth']
  if (!desktopWidth) {
    throw new Error('breakpoint.module.scss does not export desktopWidth')
  }

  return window.matchMedia(`(min-width: ${desktopWidth})`)
}

export function isDesktopWidth(): boolean {
  return matchDesktopWidth().matches
}

export function followDesktopWidth(onChange: () => void): () => void {
  const query = matchDesktopWidth()
  query.addEventListener('change', onChange)

  return () => query.removeEventListener('change', onChange)
}

export function useIsDesktopWidth(): boolean {
  return useSyncExternalStore(followDesktopWidth, isDesktopWidth)
}
