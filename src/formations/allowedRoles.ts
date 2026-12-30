import { roles } from './data'
import type { Phase, PositionId, Role } from './schemas'
import { getPlayerPosition } from './getPlayerPosition'

export function allowedRoles(positionsLeftToRight: readonly PositionId[], playerIndex: number, phase: Phase): Role[] {
  const { position, numOfPlayersInPosition, indexFromLeftInPosition } = getPlayerPosition(positionsLeftToRight, playerIndex)
  const isOuterCentreBack = position === 'DC' && numOfPlayersInPosition === 3 && indexFromLeftInPosition !== 1

  return roles.filter((role) => role.phase === phase && role.positions.includes(position) && (!role.outerCentreBacksOnly || isOuterCentreBack))
}
