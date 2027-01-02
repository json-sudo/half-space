import type { PointerEvent } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { findPicked } from './findPicked'
import { readPickableShapes } from './readDrawing'
import { findSelectableId } from './selectable'
import type { Point } from './shapeGeometry'

export type Press = {
  pointerId: number
  pickedId: string | null
  isOnSurface: boolean
  from: Point
  latest: Point
  grabOffset: Point
  gesture: 'tap' | 'drag' | 'neither'
  spotBeforeDrag: PitchCoordinates | null
}

export function toPoint({ clientX, clientY }: PointerEvent): Point {
  return { x: clientX, y: clientY }
}

export function isOnPitchSurface(target: EventTarget): boolean {
  return target instanceof Element && target.closest('[data-pitch-surface]') !== null
}

export function startPress(drawing: SVGSVGElement, event: PointerEvent): Press {
  const point = toPoint(event)
  const shapes = readPickableShapes(drawing)
  const pickedId = findPicked(shapes, point, findSelectableId(event.target))
  const centre = shapes.find(({ id }) => id === pickedId)?.centre ?? point

  return {
    pointerId: event.pointerId,
    pickedId,
    isOnSurface: isOnPitchSurface(event.target),
    from: point,
    latest: point,
    grabOffset: { x: centre.x - point.x, y: centre.y - point.y },
    gesture: 'tap',
    spotBeforeDrag: null,
  }
}
