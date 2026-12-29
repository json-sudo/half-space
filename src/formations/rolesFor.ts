import { roles } from './data'
import type { Phase, PositionId, Role } from './schemas'
import { sharedPosition } from './sharedPosition'

export function rolesFor(
  positionsLeftToRight: readonly PositionId[],
  playerIndex: number,
  phase: Phase,
): Role[] {
  const { position, count, fromLeft } = sharedPosition(positionsLeftToRight, playerIndex)
  const isOuterCentreBack = position === 'DC' && count === 3 && fromLeft !== 1

  return roles.filter(
    (role) =>
      role.phase === phase &&
      role.positions.includes(position) &&
      (!role.outerCentreBacksOnly || isOuterCentreBack),
  )
}
