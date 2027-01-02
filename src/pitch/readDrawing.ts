import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, toCoordinates } from '../plan/pitchMeasurements'
import type { PickableShape } from './findPicked'
import type { Point } from './shapeGeometry'
import { OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'

function readShape(button: Element): PickableShape[] {
  const id = button.getAttribute('data-selects')
  const outline = button.querySelector<SVGGraphicsElement>('[data-outline]')
  if (id === null || !outline) return []

  const box = outline.getBoundingClientRect()
  const isLaidOut = box.width > 0
  if (!isLaidOut) return []

  const size = SHAPE_SIZE * (outline.getScreenCTM()?.a ?? 0)
  const isSquare = outline.tagName === 'rect'
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }

  return [{ id, centre, halfSize: size / 2, cornerRadius: isSquare ? OPPONENT_CORNER_SHARE * size : size / 2 }]
}

export function readPickableShapes(drawing: SVGSVGElement): PickableShape[] {
  return [...drawing.querySelectorAll('[role="button"][data-selects]')].flatMap(readShape)
}

export function toPitchCoordinates(drawing: SVGSVGElement, { x, y }: Point): PitchCoordinates | null {
  const matrix = drawing.getScreenCTM()
  if (!matrix) return null

  return toCoordinates({ across: (x - matrix.e) / matrix.a, along: PITCH_LENGTH - (y - matrix.f) / matrix.d })
}
