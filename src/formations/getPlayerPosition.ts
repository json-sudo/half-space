import type { PositionId } from './schemas'

export type PlayerPosition = {
  position: PositionId
  numOfPlayersInPosition: number
  indexFromLeftInPosition: number
}

export function getPlayerPosition(positionsLeftToRight: readonly PositionId[], playerIndex: number): PlayerPosition {
  const position = positionsLeftToRight[playerIndex]
  if (position === undefined) {
    throw new RangeError(`No player at index ${playerIndex} in a team of ${positionsLeftToRight.length}`)
  }

  const isSamePosition = (positionInTeam: PositionId) => positionInTeam === position

  return {
    position,
    numOfPlayersInPosition: positionsLeftToRight.filter(isSamePosition).length,
    indexFromLeftInPosition: positionsLeftToRight.slice(0, playerIndex).filter(isSamePosition).length,
  }
}
