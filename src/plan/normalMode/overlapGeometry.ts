import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from '../pitchSize'

const PLAYER_WIDTH = 0.056 * PITCH_WIDTH
// At one width apart, a circle can still clip the corner of a rounded square
const MIN_DISTANCE = 1.25 * PLAYER_WIDTH
// Without it, rounding can make a player moved to exactly the minimum distance look too close forever
const TOLERANCE = 1e-9
const HALF_PLAYER_ON_Y_SCALE = (PLAYER_WIDTH / 2 / PITCH_LENGTH) * 100

function metresAcross(first: PitchCoordinates, second: PitchCoordinates): number {
  return ((first.x - second.x) * PITCH_WIDTH) / 100
}

export function isTooClose(first: PitchCoordinates, second: PitchCoordinates): boolean {
  const metresAlong = ((first.y - second.y) * PITCH_LENGTH) / 100

  return Math.hypot(metresAcross(first, second), metresAlong) < MIN_DISTANCE - TOLERANCE
}

// How far along the pitch two players must be to stay apart, given how far apart they are across it
export function getClearance(first: PitchCoordinates, second: PitchCoordinates): number {
  const metresAlong = Math.sqrt(Math.max(0, MIN_DISTANCE ** 2 - metresAcross(first, second) ** 2))

  return (metresAlong / PITCH_LENGTH) * 100
}

export function fitsOnPitch(y: number): boolean {
  return y >= HALF_PLAYER_ON_Y_SCALE - TOLERANCE && y <= 100 - HALF_PLAYER_ON_Y_SCALE + TOLERANCE
}

// Nearest first. When two are as near, the one towards y = 100, the defending team's own goal, comes first
export function listClearYs(player: PitchCoordinates, opponents: readonly PitchCoordinates[]): number[] {
  return opponents
    .flatMap((opponent) => {
      const clearance = getClearance(player, opponent)

      return clearance > 0 ? [opponent.y - clearance, opponent.y + clearance] : []
    })
    .filter((y) => !opponents.some((opponent) => isTooClose({ x: player.x, y }, opponent)))
    .toSorted((first, second) => {
      const difference = Math.abs(first - player.y) - Math.abs(second - player.y)

      return Math.abs(difference) < TOLERANCE ? second - first : difference
    })
}
