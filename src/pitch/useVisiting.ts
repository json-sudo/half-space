import { type FocusEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react'
import { findNextStop } from './findNextStop'
import { findSelectableId } from './selectable'

type Handlers = {
  onOpen: (id: string) => void
  onVisit: (player: Element) => void
}

type KeyActions = {
  stops: readonly string[]
  onOpen: (id: string) => void
  focusPlayer: (id: string) => void
}

function handlePitchKey(event: KeyboardEvent, { stops, onOpen, focusPlayer }: KeyActions): void {
  const id = findSelectableId(event.target)
  if (id === null || event.altKey || event.ctrlKey || event.metaKey) return

  if (event.key === 'Enter') {
    event.preventDefault()
    onOpen(id)
    return
  }
  if (event.key === ' ') {
    event.preventDefault()
    return
  }

  const nextId = findNextStop(stops, id, event.key)
  if (nextId === null) return
  event.preventDefault()
  focusPlayer(nextId)
}

export function useVisiting(stops: readonly string[], { onOpen, onVisit }: Handlers) {
  const pitchRef = useRef<SVGSVGElement>(null)
  const [lastVisitedId, setLastVisitedId] = useState<string | null>(null)
  const [keyboardReachedId, setKeyboardReachedId] = useState<string | null>(null)
  const tabStopId = lastVisitedId !== null && stops.includes(lastVisitedId) ? lastVisitedId : (stops[0] ?? null)

  function findPlayer(playerId: string): SVGElement | null {
    return pitchRef.current?.querySelector<SVGElement>(`[role="button"][data-selects="${playerId}"]`) ?? null
  }

  function focusPlayer(playerId: string) {
    findPlayer(playerId)?.focus()
  }

  function focusTabStop() {
    if (tabStopId !== null) focusPlayer(tabStopId)
  }

  useLayoutEffect(() => {
    const focused = document.activeElement
    if (pitchRef.current?.contains(focused) && focused?.matches('[data-presence="leaving"]')) focusTabStop()
  })

  function visit({ target }: FocusEvent) {
    const id = findSelectableId(target)
    if (id === null || !(target instanceof Element)) return
    setLastVisitedId(id)
    setKeyboardReachedId(target.matches(':focus-visible') ? id : null)
    onVisit(target)
  }

  function leave() {
    setKeyboardReachedId(null)
  }

  function reachByKeyboard({ target }: KeyboardEvent) {
    setKeyboardReachedId(findSelectableId(target))
  }

  function moveOrOpen(event: KeyboardEvent) {
    handlePitchKey(event, { stops, onOpen, focusPlayer })
  }

  return {
    pitchRef,
    tabStopId,
    keyboardReachedId,
    findPlayer,
    focusPlayer,
    focusTabStop,
    visit,
    leave,
    reachByKeyboard,
    moveOrOpen,
  }
}
