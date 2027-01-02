import type { RefObject } from 'react'
import { findScrollStep } from './findScrollStep'
import type { Press } from './press'
import { useEveryFrame } from './useEveryFrame'

type Options = {
  pressRef: RefObject<Press | null>
  readVisibleBottom: () => number
  onScroll: (press: Press) => void
}

export function useScrollAtEdges(isDragging: boolean, { pressRef, readVisibleBottom, onScroll }: Options): void {
  useEveryFrame(isDragging, () => {
    const press = pressRef.current
    if (press?.gesture !== 'drag') return
    const step = findScrollStep(press.latest.y, readVisibleBottom())
    if (step === 0) return

    const scrolledBefore = window.scrollY
    window.scrollBy(0, step)
    if (window.scrollY !== scrolledBefore) onScroll(press)
  })
}
