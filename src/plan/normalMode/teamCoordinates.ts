import { getFormationPositions, type PlayerPosition } from '../../formations/playerPositions'
import { getStartingCoordinates, type PitchCoordinates } from '../../formations/startingCoordinates'

const GOALKEEPER: PlayerPosition = { position: 'GK', indexFromLeft: 0 }

export type PositionWithCoordinates = { position: PlayerPosition; coordinates: PitchCoordinates }

export type Side = { isDefending: boolean }

export function moveToOtherEnd({ x, y }: PitchCoordinates): PitchCoordinates {
  return { x: 100 - x, y: 100 - y }
}

function withCoordinates(teamPositions: readonly PlayerPosition[], position: PlayerPosition, { isDefending }: Side): PositionWithCoordinates {
  const attackingCoordinates = getStartingCoordinates(teamPositions, position, 'inPossession')

  return { position, coordinates: isDefending ? moveToOtherEnd(attackingCoordinates) : attackingCoordinates }
}

export function getGoalkeeperCoordinates(side: Side): PositionWithCoordinates {
  return withCoordinates([GOALKEEPER], GOALKEEPER, side)
}

export function getOutfieldCoordinates(formationId: string, side: Side): PositionWithCoordinates[] {
  const outfieldPositions = getFormationPositions(formationId, { hasGoalkeeper: false })

  return outfieldPositions.map((position) => withCoordinates(outfieldPositions, position, side))
}
