import { type RefObject, useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { readKeyStep } from '../pitch/arrowStep'
import type { PitchHandle } from '../pitch/Pitch'
import type { Move, PitchMoves } from '../pitch/moveReducer'
import type { PitchMetres } from '../plan/pitchMeasurements'
import { isComposingKey } from './isComposingKey'
import { keepInView } from './keepAbovePanel'

type Options = {
  move: Move | null
  moves: PitchMoves | undefined
  selectedId: string | null
  pitchRef: RefObject<PitchHandle | null>
  panelRef: RefObject<HTMLElement | null>
  moveButtonRef: RefObject<HTMLButtonElement | null>
}

function useArrowKeysFromPanel(panelRef: RefObject<HTMLElement | null>, moveBy: (metres: PitchMetres) => void, isOn: boolean): void {
  useEffect(() => {
    if (!isOn) return undefined

    function handleKeyDown(event: KeyboardEvent) {
      const step = readKeyStep(event)
      const isFromPanelOrNowhere = event.target === document.body || (event.target instanceof Node && panelRef.current?.contains(event.target))
      if (!step || !isFromPanelOrNowhere || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || isComposingKey(event)) return

      event.preventDefault()
      moveBy(step)
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  })
}

export function useMoveButton({ move, moves, selectedId, pitchRef, panelRef, moveButtonRef }: Options) {
  const upButtonRef = useRef<HTMLButtonElement>(null)
  const isInUse = move?.way === 'moveButton' && move.id === selectedId

  function keepPlayerInView(playerId: string): void {
    keepInView(pitchRef.current?.findPlayer(playerId) ?? null, panelRef.current)
  }

  function moveBy(metres: PitchMetres): void {
    if (!moves || !move) return
    flushSync(() => moves.moveBy(metres))
    keepPlayerInView(move.id)
  }

  function start(): void {
    if (!moves || selectedId === null) return
    moves.cancel()
    flushSync(() => moves.start(selectedId, 'moveButton'))
    upButtonRef.current?.focus()
    keepPlayerInView(selectedId)
  }

  function focusMoveButton(): void {
    moveButtonRef.current?.focus()
  }

  function end(finishOrCancel: () => void): void {
    flushSync(finishOrCancel)
    focusMoveButton()
  }

  useArrowKeysFromPanel(panelRef, moveBy, isInUse)

  return {
    isInUse,
    upButtonRef,
    moveBy,
    start,
    focusMoveButton,
    finish: () => moves && end(moves.finish),
    cancel: () => moves && end(moves.cancel),
  }
}
