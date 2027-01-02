import { type RefObject, useEffect } from 'react'
import type { Press } from './press'

export function useHoldPageStill(drawingRef: RefObject<SVGSVGElement | null>, pressRef: RefObject<Press | null>): void {
  useEffect(() => {
    const drawing = drawingRef.current
    function holdPageStill(event: Event) {
      if (pressRef.current?.pickedId) event.preventDefault()
    }
    // A drag redraws players, and once what the finger went down on is removed, its touches no longer reach the pitch
    function holdPageStillFromTouchTarget({ target }: Event) {
      target?.addEventListener('touchmove', holdPageStill, { passive: false })
    }

    drawing?.addEventListener('touchstart', holdPageStillFromTouchTarget, { passive: true })
    drawing?.addEventListener('touchmove', holdPageStill, { passive: false })

    return () => {
      drawing?.removeEventListener('touchstart', holdPageStillFromTouchTarget)
      drawing?.removeEventListener('touchmove', holdPageStill)
    }
  }, [drawingRef, pressRef])
}
