import { useEffect } from 'react'

export function useEscapeDuringDrag(isDragging: boolean, onEscape: () => void): void {
  useEffect(() => {
    if (!isDragging) return undefined

    function cancelOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onEscape()
    }

    document.addEventListener('keydown', cancelOnEscape, { capture: true })

    return () => document.removeEventListener('keydown', cancelOnEscape, { capture: true })
  })
}
