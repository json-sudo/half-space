import { formations, positions } from './data'
import type { PositionId } from './schemas'

export type PlayerPosition = {
  position: PositionId
  indexFromLeft: number
}

export function getFormationPositions(formationId: string, { hasGoalkeeper }: { hasGoalkeeper: boolean }): PlayerPosition[] {
  const formation = formations.find(({ id }) => id === formationId)
  if (!formation) {
    throw new RangeError(`No formation with the id ${formationId}`)
  }
  const positionsLeftToRight: PositionId[] = hasGoalkeeper ? ['GK', ...formation.outfieldPositions] : formation.outfieldPositions

  return positionsLeftToRight.map((position, playerIndex) => ({
    position,
    indexFromLeft: positionsLeftToRight.slice(0, playerIndex).filter((earlier) => earlier === position).length,
  }))
}

function playersIn(teamPositions: readonly PlayerPosition[], position: PositionId): PlayerPosition[] {
  return teamPositions.filter((player) => player.position === position)
}

export function isPositionFull(teamPositions: readonly PlayerPosition[], position: PositionId): boolean {
  const mostPlayersInPosition = Object.keys(positions[position].xCoordinates).length

  return playersIn(teamPositions, position).length >= mostPlayersInPosition
}

export function countPlayersSharingPosition(teamPositions: readonly PlayerPosition[], { position, indexFromLeft }: PlayerPosition): number {
  const sharingPlayers = playersIn(teamPositions, position)
  if (!sharingPlayers.some((player) => player.indexFromLeft === indexFromLeft)) {
    throw new RangeError(`No player ${indexFromLeft} from the left at ${position}`)
  }
  return sharingPlayers.length
}
