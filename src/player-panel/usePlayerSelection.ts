import { type ComponentProps, useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BALL_ID } from '../pitch/Ball'
import type { Pitch, PitchHandle } from '../pitch/Pitch'
import type { PitchPlayer } from '../pitch/Player'
import { keepAbovePanel } from './keepAbovePanel'
import { useEscapeKey } from './useEscapeKey'

export function usePlayerSelection({ players, ball }: Pick<ComponentProps<typeof Pitch>, 'players' | 'ball'>) {
  const pitchRef = useRef<PitchHandle>(null)
  const panelRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const ballSubject = ball && selectedId === BALL_ID ? BALL_ID : undefined
  const subject: PitchPlayer | typeof BALL_ID | undefined = ballSubject ?? players.find(({ id }) => id === selectedId)
  if (selectedId !== null && !subject) {
    setSelectedId(null)
  }

  function openPanel(id: string) {
    flushSync(() => setSelectedId(id))
    closeButtonRef.current?.focus()
  }

  function closePanel() {
    flushSync(() => setSelectedId(null))
    if (selectedId !== null) pitchRef.current?.focusPlayer(selectedId)
  }

  const takeBackLostFocus = useCallback(() => {
    if (document.activeElement === document.body) pitchRef.current?.focusTabStop()
  }, [])

  const keepVisitedAbovePanel = (player: Element) => keepAbovePanel(player, panelRef.current)

  useEscapeKey(closePanel, { isOn: selectedId !== null })

  useLayoutEffect(() => {
    if (selectedId !== null) keepAbovePanel(pitchRef.current?.findPlayer(selectedId) ?? null, panelRef.current)
  }, [selectedId])

  return {
    selectedId,
    subject,
    pitchRef,
    panelRef,
    closeButtonRef,
    select: setSelectedId,
    openPanel,
    closePanel,
    keepVisitedAbovePanel,
    takeBackLostFocus,
  }
}
