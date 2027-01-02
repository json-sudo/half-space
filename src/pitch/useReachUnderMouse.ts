import { type PointerEvent, type RefObject, useState } from 'react'
import { findPicked } from './findPicked'
import { toPoint } from './press'
import { readPickableShapes } from './readDrawing'

export function useReachUnderMouse(drawingRef: RefObject<SVGSVGElement | null>) {
  const [isWithinReach, setIsWithinReach] = useState(false)

  function show(event: PointerEvent) {
    const drawing = drawingRef.current
    if (!drawing || event.pointerType !== 'mouse') return

    setIsWithinReach(findPicked(readPickableShapes(drawing), toPoint(event), null) !== null)
  }

  return { isWithinReach, show, hide: () => setIsWithinReach(false) }
}
