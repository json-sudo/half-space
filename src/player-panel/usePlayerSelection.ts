import { type ComponentProps, type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BALL_ID } from '../pitch/Ball'
import type { Pitch, PitchHandle } from '../pitch/Pitch'
import type { PitchPlayer } from '../pitch/Player'
import { keepAbovePanel } from './keepAbovePanel'

function keepPlayerAbovePanel(playerId: string | null, pitchRef: RefObject<PitchHandle | null>, panelRef: RefObject<HTMLElement | null>): void {
  if (playerId !== null) keepAbovePanel(pitchRef.current?.findPlayer(playerId) ?? null, panelRef.current)
}

export function usePlayerSelection({ players, ball }: Pick<ComponentProps<typeof Pitch>, 'players' | 'ball'>) {
  const pitchRef = useRef<PitchHandle>(null)
  const panelRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const nameBoxRef = useRef<HTMLInputElement>(null)
  const moveButtonRef = useRef<HTMLButtonElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const ballSubject = ball && selectedId === BALL_ID ? BALL_ID : undefined
  const subject: PitchPlayer | typeof BALL_ID | undefined = ballSubject ?? players.find(({ id }) => id === selectedId)
  if (selectedId !== null && !subject) {
    setSelectedId(null)
  }

  function openPanel(id: string) {
    flushSync(() => setSelectedId(id))
    const nameBox = nameBoxRef.current
    if (nameBox) {
      nameBox.focus()
      nameBox.select()
    } else {
      const firstControl = moveButtonRef.current ?? closeButtonRef.current
      firstControl?.focus()
    }
  }

  function returnToPlayer() {
    if (selectedId !== null) pitchRef.current?.focusPlayer(selectedId)
  }

  function closePanel() {
    flushSync(() => setSelectedId(null))
    returnToPlayer()
  }

  const takeBackLostFocus = useCallback(() => {
    if (document.activeElement === document.body) pitchRef.current?.focusTabStop()
  }, [])

  const keepVisitedAbovePanel = (player: Element) => keepAbovePanel(player, panelRef.current)

  const keepSelectedAbovePanel = () => keepPlayerAbovePanel(selectedId, pitchRef, panelRef)

  useLayoutEffect(() => {
    keepPlayerAbovePanel(selectedId, pitchRef, panelRef)
  }, [selectedId])

  return {
    selectedId,
    subject,
    pitchRef,
    panelRef,
    closeButtonRef,
    nameBoxRef,
    moveButtonRef,
    select: setSelectedId,
    openPanel,
    returnToPlayer,
    closePanel,
    keepVisitedAbovePanel,
    keepSelectedAbovePanel,
    takeBackLostFocus,
  }
}
