// In CSS pixels, how near the top or bottom a drag has to be before the page scrolls
const EDGE_ZONE = 48
// Reached at the edge itself, so that a drag can choose how fast the page goes
const MOST_PIXELS_PER_FRAME = 12

function getStep(depthIntoZone: number): number {
  return Math.ceil(MOST_PIXELS_PER_FRAME * Math.min(1, depthIntoZone / EDGE_ZONE))
}

export function findScrollStep(pointerY: number, visibleBottom: number): number {
  const intoTop = EDGE_ZONE - pointerY
  if (intoTop > 0) return -getStep(intoTop)
  const intoBottom = pointerY - (visibleBottom - EDGE_ZONE)

  return intoBottom > 0 ? getStep(intoBottom) : 0
}
