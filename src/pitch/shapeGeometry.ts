export type Point = { x: number; y: number }
export type Box = { left: number; right: number; top: number; bottom: number }
export type Shape = { centre: Point; halfSize: number; cornerRadius: number }

export function doesShapeOverlap({ centre, halfSize, cornerRadius }: Shape, box: Box): boolean {
  const innerHalf = halfSize - cornerRadius
  const across = Math.max(0, box.left - (centre.x + innerHalf), centre.x - innerHalf - box.right)
  const down = Math.max(0, box.top - (centre.y + innerHalf), centre.y - innerHalf - box.bottom)

  return Math.hypot(across, down) < cornerRadius
}

export function isPointInShape(shape: Shape, { x, y }: Point): boolean {
  return doesShapeOverlap(shape, { left: x, right: x, top: y, bottom: y })
}

export function getDistanceBetween(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y)
}
