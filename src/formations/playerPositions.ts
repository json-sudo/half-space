import { formations, positions } from './data'
import type { PositionId } from './schemas'

export type PlayerPosition = {
  position: PositionId
  indexFromLeft: number
}

// The back line reads left to right with its wing backs, as the 5 at the back formations list it
const POSITIONS_FROM_DEFENCE_UP: readonly PositionId[] = ['GK', 'DL', 'WBL', 'DC', 'DR', 'WBR', 'DM', 'ML', 'MC', 'MR', 'AML', 'AMC', 'AMR', 'ST']

export function compareFromDefenceUp(first: PlayerPosition, second: PlayerPosition): number {
  const positionsApart = POSITIONS_FROM_DEFENCE_UP.indexOf(first.position) - POSITIONS_FROM_DEFENCE_UP.indexOf(second.position)

  return positionsApart || first.indexFromLeft - second.indexFromLeft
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
