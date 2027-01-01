import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { getDistance, getMetresBetween, PITCH_WIDTH, toCoordinates } from '../pitchMeasurements'

// 1.25 widths of a 5.6% player, because at one width a circle can still clip the corner of a rounded square
const MIN_OPPONENT_DISTANCE = 0.07 * PITCH_WIDTH
// The player width that overlap prevention keeps on the pitch, which is not the width a player is drawn at
const EDGE_PLAYER_WIDTH = 0.056 * PITCH_WIDTH
// Without it, rounding can make a player moved to exactly the minimum distance look too close forever
const TOLERANCE = 1e-9
const HALF_PLAYER_ON_Y_SCALE = toCoordinates({ across: 0, along: EDGE_PLAYER_WIDTH / 2 }).y

export function isTooClose(first: PitchCoordinates, second: PitchCoordinates): boolean {
  return getDistance(first, second) < MIN_OPPONENT_DISTANCE - TOLERANCE
}

// How far along the pitch two players must be to stay apart, given how far apart they are across it
export function getClearance(first: PitchCoordinates, second: PitchCoordinates): number {
  const { across } = getMetresBetween(first, second)
  const along = Math.sqrt(Math.max(0, MIN_OPPONENT_DISTANCE ** 2 - across ** 2))

  return toCoordinates({ across: 0, along }).y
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
