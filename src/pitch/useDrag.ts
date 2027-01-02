import { type MouseEvent, type PointerEvent, type RefObject, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Move, PitchMoves } from './moveReducer'
import { isOnPitchSurface, type Press, startPress, toPoint } from './press'
import type { Point } from './shapeGeometry'
import { toPitchCoordinates } from './readDrawing'
import { findSelectableId } from './selectable'
import { getDistanceBetween } from './shapeGeometry'
import { useEscapeDuringDrag } from './useEscapeDuringDrag'
import { useHoldPageStill } from './useHoldPageStill'
import { useReachUnderMouse } from './useReachUnderMouse'
import { useScrollAtEdges } from './useScrollAtEdges'

// In CSS pixels, a pointer that moves less than this has tapped
const LEAST_DRAG_DISTANCE = 5

export type Click = { id: string | null; isOnSurface: boolean; at: Point | null }

type Options = {
  drawingRef: RefObject<SVGSVGElement | null>
  moves: PitchMoves | undefined
  move: Move | null
  onPickUp: (id: string) => void
  onDrop: (id: string) => void
  onEscapeMoveButton: () => void
  readVisibleBottom: () => number
}

function leaveTextField(): void {
  if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
}

export function useDrag({ drawingRef, moves, move, onPickUp, onDrop, onEscapeMoveButton, readVisibleBottom }: Options) {
  const pressRef = useRef<Press | null>(null)
  const releasedRef = useRef<Press | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const reach = useReachUnderMouse(drawingRef)

  function cancelDrag() {
    moves?.cancel()
    setIsDragging(false)
  }

  function abandon() {
    const abandoned = pressRef.current
    pressRef.current = null
    if (abandoned?.gesture !== 'drag') return

    if (abandoned.spotBeforeDrag) {
      moves?.moveTo(abandoned.spotBeforeDrag)
      setIsDragging(false)
    } else {
      cancelDrag()
    }
  }

  function press(event: PointerEvent) {
    const drawing = drawingRef.current
    if (!drawing || !event.isPrimary || event.button !== 0) return
    abandon()

    const started = startPress(drawing, event)
    releasedRef.current = null
    pressRef.current = started
    drawing.setPointerCapture(event.pointerId)
    if (started.pickedId !== null) leaveTextField()
    if (move?.way === 'keyboard') moves?.cancel()
  }

  function follow({ latest, grabOffset }: Press) {
    const drawing = drawingRef.current
    const coordinates = drawing && toPitchCoordinates(drawing, { x: latest.x + grabOffset.x, y: latest.y + grabOffset.y })
    if (coordinates) moves?.moveTo(coordinates)
  }

  function startDragging(current: Press): Press {
    const isPartOfMove = move?.way === 'moveButton' && move.id === current.pickedId
    if (!moves || current.pickedId === null || (move && !isPartOfMove)) return { ...current, gesture: 'neither' }

    onPickUp(current.pickedId)
    if (!isPartOfMove) moves.start(current.pickedId, 'drag')
    setIsDragging(true)

    return { ...current, gesture: 'drag', spotBeforeDrag: isPartOfMove ? move.to : null }
  }

  function track(event: PointerEvent) {
    const current = pressRef.current
    if (!current) {
      reach.show(event)
      return
    }
    if (event.pointerId !== current.pointerId) return

    const moved = { ...current, latest: toPoint(event) }
    const hasLeftTap = moved.gesture === 'tap' && getDistanceBetween(moved.from, moved.latest) >= LEAST_DRAG_DISTANCE
    const next = hasLeftTap ? startDragging(moved) : moved
    pressRef.current = next
    if (next.gesture === 'drag') follow(next)
  }

  function drop(dropped: Press) {
    follow(dropped)
    if (move?.way !== 'moveButton') flushSync(() => moves?.finish())
    setIsDragging(false)
    if (dropped.pickedId !== null) onDrop(dropped.pickedId)
  }

  function release(event: PointerEvent) {
    const current = pressRef.current
    if (!current || event.pointerId !== current.pointerId) return

    const isDrop = current.gesture === 'drag'
    const released = { ...current, latest: toPoint(event) }
    pressRef.current = null
    releasedRef.current = isDrop ? { ...released, gesture: 'neither' } : released
    if (isDrop) drop(released)
  }

  function interrupt(event: PointerEvent) {
    if (event.pointerId === pressRef.current?.pointerId) abandon()
  }

  function readClick({ detail, target }: MouseEvent): Click | null {
    const released = releasedRef.current
    releasedRef.current = null
    // A keyboard or screen reader clicks the element itself, with no press before it
    if (!released || detail === 0) return { id: findSelectableId(target), isOnSurface: isOnPitchSurface(target), at: null }

    return released.gesture === 'tap' ? { id: released.pickedId, isOnSurface: released.isOnSurface, at: released.latest } : null
  }

  useHoldPageStill(drawingRef, pressRef)
  useEscapeDuringDrag(isDragging, () => {
    if (pressRef.current) pressRef.current = { ...pressRef.current, gesture: 'neither' }
    flushSync(cancelDrag)
    if (move?.way === 'moveButton') onEscapeMoveButton()
  })
  useScrollAtEdges(isDragging, { pressRef, readVisibleBottom, onScroll: follow })

  return {
    isDragging,
    isWithinReach: reach.isWithinReach,
    readClick,
    handlers: {
      onPointerDown: press,
      onPointerMove: track,
      onPointerUp: release,
      onPointerCancel: interrupt,
      onLostPointerCapture: interrupt,
      onPointerLeave: reach.hide,
      onContextMenu: (event: MouseEvent) => {
        if (pressRef.current?.pickedId) event.preventDefault()
      },
    },
  }
}
