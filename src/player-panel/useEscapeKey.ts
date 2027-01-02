import { useEffect } from 'react'

export function useEscapeKey(onEscape: () => void, { isOn }: { isOn: boolean }): void {
  useEffect(() => {
    if (!isOn) return undefined

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) onEscape()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  })
}
