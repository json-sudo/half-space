import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { toPlayerName } from '../playerName'
import type { NormalModePlan, NormalModePlayer } from './normalModePlan'
import { sendToBench, updatePlayer } from './teamUpdates'

// Moving out and back can leave a rounding error, which nobody can see
const TOLERANCE = 1e-9

function isOnScale(coordinate: number): boolean {
  return coordinate >= 0 && coordinate <= 100
}

function assertOnPitch({ x, y }: PitchCoordinates): void {
  if (!isOnScale(x) || !isOnScale(y)) {
    throw new RangeError(`The coordinates ${x}, ${y} are off the pitch`)
  }
}

function isSameSpot(first: PitchCoordinates, second: PitchCoordinates): boolean {
  return Math.abs(first.x - second.x) < TOLERANCE && Math.abs(first.y - second.y) < TOLERANCE
}

function isStandingAt(player: NormalModePlayer, coordinates: PitchCoordinates): boolean {
  return player.coordinates !== null && isSameSpot(player.coordinates, coordinates)
}

export function movePlayer(plan: NormalModePlan, { playerId, coordinates }: { playerId: string; coordinates: PitchCoordinates }): NormalModePlan {
  assertOnPitch(coordinates)

  return updatePlayer(plan, playerId, (player) => (isStandingAt(player, coordinates) ? player : { ...player, coordinates, isMovedByUser: true }))
}

export function takePlayerOff(plan: NormalModePlan, { playerId }: { playerId: string }): NormalModePlan {
  return updatePlayer(plan, playerId, sendToBench)
}

export function moveBall(plan: NormalModePlan, { coordinates }: { coordinates: PitchCoordinates }): NormalModePlan {
  assertOnPitch(coordinates)

  return isSameSpot(plan.ball, coordinates) ? plan : { ...plan, ball: coordinates }
}

export function namePlayer(plan: NormalModePlan, { playerId, typedName }: { playerId: string; typedName: string }): NormalModePlan {
  return updatePlayer(plan, playerId, (player) => ({ ...player, name: toPlayerName(typedName) }))
}
