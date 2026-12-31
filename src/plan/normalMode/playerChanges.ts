import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { toPlayerName } from '../playerName'
import type { NormalModePlan, NormalModePlayer } from './normalModePlan'
import { sendToBench, updatePlayer } from './teamUpdates'

function isOnScale(coordinate: number): boolean {
  return coordinate >= 0 && coordinate <= 100
}

function assertOnPitch({ x, y }: PitchCoordinates): void {
  if (!isOnScale(x) || !isOnScale(y)) {
    throw new RangeError(`The coordinates ${x}, ${y} are off the pitch`)
  }
}

function isStandingAt(player: NormalModePlayer, { x, y }: PitchCoordinates): boolean {
  return player.coordinates?.x === x && player.coordinates.y === y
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

  return { ...plan, ball: coordinates }
}

export function namePlayer(plan: NormalModePlan, { playerId, typedName }: { playerId: string; typedName: string }): NormalModePlan {
  return updatePlayer(plan, playerId, (player) => ({ ...player, name: toPlayerName(typedName) }))
}
