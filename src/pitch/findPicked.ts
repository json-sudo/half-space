import { BALL_ID } from './Ball'
import { getDistanceBetween, isPointInShape, type Point, type Shape } from './shapeGeometry'

// In CSS pixels. It gives every player a 44px target, however small they are drawn
const REACH = 22

export type PickableShape = Shape & { id: string }

function findNearest(shapes: readonly PickableShape[], point: Point): string | null {
  const [nearest] = shapes.toSorted((first, second) => getDistanceBetween(first.centre, point) - getDistanceBetween(second.centre, point))

  return nearest?.id ?? null
}

export function findPicked(shapes: readonly PickableShape[], point: Point, pressedId: string | null): string | null {
  const ball = shapes.find(({ id }) => id === BALL_ID)
  if (ball && isPointInShape(ball, point)) return BALL_ID

  const pressedFirst = shapes.toSorted((first, second) => Number(second.id === pressedId) - Number(first.id === pressedId))
  const isUnderPoint = (shape: PickableShape) => isPointInShape(shape, point)
  const isInReach = (shape: PickableShape) => getDistanceBetween(shape.centre, point) <= REACH
  if (shapes.some(isUnderPoint)) {
    return findNearest(
      pressedFirst.filter((shape) => isUnderPoint(shape) || isInReach(shape)),
      point,
    )
  }

  return pressedId ?? findNearest(pressedFirst.filter(isInReach), point)
}
