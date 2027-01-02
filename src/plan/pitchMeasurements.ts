import type { PitchCoordinates } from '../formations/startingCoordinates'

export const PITCH_WIDTH = 68
export const PITCH_LENGTH = 105
export const PENALTY_AREA_WIDTH = 40.3
export const SIX_YARD_BOX_WIDTH = 18.3

export type PitchMetres = { across: number; along: number }

export function toMetres({ x, y }: PitchCoordinates): PitchMetres {
  return { across: (x * PITCH_WIDTH) / 100, along: (y * PITCH_LENGTH) / 100 }
}

export function toCoordinates({ across, along }: PitchMetres): PitchCoordinates {
  return { x: (across / PITCH_WIDTH) * 100, y: (along / PITCH_LENGTH) * 100 }
}

export function getMetresBetween(from: PitchCoordinates, to: PitchCoordinates): PitchMetres {
  return toMetres({ x: to.x - from.x, y: to.y - from.y })
}

export function getDistance(first: PitchCoordinates, second: PitchCoordinates): number {
  const { across, along } = getMetresBetween(first, second)

  return Math.hypot(across, along)
}

function stopAtLine(coordinate: number): number {
  return Math.min(100, Math.max(0, coordinate))
}

export function stopAtPitchLines({ x, y }: PitchCoordinates): PitchCoordinates {
  return { x: stopAtLine(x), y: stopAtLine(y) }
}

export function moveByMetres({ x, y }: PitchCoordinates, metres: PitchMetres): PitchCoordinates {
  const step = toCoordinates(metres)

  return stopAtPitchLines({ x: x + step.x, y: y + step.y })
}

export function moveToOtherEnd({ x, y }: PitchCoordinates): PitchCoordinates {
  return { x: 100 - x, y: 100 - y }
}
