import { positions } from './data'
import type { Phase } from './schemas'
import { countPlayersSharingPosition, type PlayerPosition } from './playerPositions'

export type PitchCoordinates = {
  x: number
  y: number
}

export function getStartingCoordinates(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase): PitchCoordinates {
  const numOfPlayersInPosition = countPlayersSharingPosition(teamPositions, player)
  const { xCoordinates, yCoordinates } = positions[player.position]
  const xCoordinatesByNumOfPlayers = [xCoordinates[1], xCoordinates[2], xCoordinates[3]]
  const x = xCoordinatesByNumOfPlayers[numOfPlayersInPosition - 1]?.[player.indexFromLeft]
  if (x === undefined) {
    throw new RangeError(`No x coordinate for ${numOfPlayersInPosition} players at ${player.position}`)
  }
  return { x, y: yCoordinates[phase] }
}
