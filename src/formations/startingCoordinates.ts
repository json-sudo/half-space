import { positions } from './data'
import type { Phase, PositionId } from './schemas'
import { getPlayerPosition, type PlayerPosition } from './getPlayerPosition'

export type PitchCoordinates = {
  x: number
  y: number
}

const usesAlternativeYCoordinate: Partial<Record<PositionId, (numOfPlayersInPosition: number, numOfDefenders: number) => boolean>> = {
  DC: (numOfPlayersInPosition) => numOfPlayersInPosition === 3,
  DM: (_numOfPlayersInPosition, numOfDefenders) => numOfDefenders === 4,
  AMC: (numOfPlayersInPosition) => numOfPlayersInPosition === 1,
}

function yCoordinateFor({ position, numOfPlayersInPosition }: PlayerPosition, numOfDefenders: number, phase: Phase): number {
  const { yCoordinates } = positions[position]
  const usesAlternative = phase === 'outOfPossession' && usesAlternativeYCoordinate[position]?.(numOfPlayersInPosition, numOfDefenders)

  return usesAlternative ? (yCoordinates.outOfPossessionAlternative ?? yCoordinates[phase]) : yCoordinates[phase]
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
  const numOfDefenders = positionsLeftToRight.filter((position) => position !== 'GK' && positions[position].line === 'defence').length

  return positionsLeftToRight.map((_, playerIndex) => {
    const playerPosition = getPlayerPosition(positionsLeftToRight, playerIndex)
    return { x: xCoordinateFor(playerPosition), y: yCoordinateFor(playerPosition, numOfDefenders, phase) }
  })
}
