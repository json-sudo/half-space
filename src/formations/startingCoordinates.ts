import { positions } from './data'
import type { Phase, PositionId } from './schemas'
import { getPlayerPosition, type PlayerPosition } from './getPlayerPosition'

export type PitchCoordinates = {
  x: number
  y: number
}

function xCoordinateFor({ position, numOfPlayersInPosition, indexFromLeftInPosition }: PlayerPosition): number {
  const { xCoordinates } = positions[position]
  const xCoordinatesByNumOfPlayers = [xCoordinates[1], xCoordinates[2], xCoordinates[3]]
  const x = xCoordinatesByNumOfPlayers[numOfPlayersInPosition - 1]?.[indexFromLeftInPosition]
  if (x === undefined) {
    throw new RangeError(`No x coordinate for ${numOfPlayersInPosition} players at ${position}`)
  }
  return x
}

export function startingCoordinates(positionsLeftToRight: readonly PositionId[], phase: Phase): PitchCoordinates[] {
  return positionsLeftToRight.map((_, playerIndex) => {
    const playerPosition = getPlayerPosition(positionsLeftToRight, playerIndex)
    return { x: xCoordinateFor(playerPosition), y: positions[playerPosition.position].yCoordinates[phase] }
  })
}
