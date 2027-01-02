import type { FocusEvent, KeyboardEvent } from 'react'
import { readKeyStep } from './arrowStep'
import type { Move, PitchMoves } from './moveReducer'
import { findSelectableId } from './selectable'

type Options = { move: Move | null; moves: PitchMoves | undefined }

export function useKeyboardMove({ move, moves }: Options) {
  const heldMove = move && move.way !== 'drag' ? move : null

  function pickUpOrDrop(id: string): void {
    if (id === heldMove?.id) moves?.finish()
    else moves?.start(id, 'keyboard')
  }

  function handleKeyDown(event: KeyboardEvent): boolean {
    const id = findSelectableId(event.target)
    if (!moves || id === null || event.altKey || event.ctrlKey || event.metaKey) return false

    if (event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) pickUpOrDrop(id)
      return true
    }
    if (event.key === 'Enter' && event.repeat) {
      event.preventDefault()
      return true
    }
    if (move && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault()
      return true
    }
    if (!heldMove) return false

    if (event.key === 'Enter' && (heldMove.way === 'keyboard' || id === heldMove.id)) {
      event.preventDefault()
      moves.finish()
      return true
    }
    if (heldMove.way === 'keyboard' && event.key === 'Escape') {
      event.preventDefault()
      moves.cancel()
      return true
    }
    const step = readKeyStep(event)
    if (!step) return false

    event.preventDefault()
    moves.moveBy(step)
    return true
  }

  function handleBlur({ target, relatedTarget, currentTarget }: FocusEvent): void {
    const hasOnlyLeftTheWindow = relatedTarget === null && document.activeElement === target
    if (heldMove?.way !== 'keyboard' || hasOnlyLeftTheWindow || currentTarget.contains(relatedTarget)) return

    moves?.cancel()
  }

  return { handleKeyDown, handleBlur }
}
