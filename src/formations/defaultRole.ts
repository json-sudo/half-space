import { defaultRoles, roles } from './data'
import type { Phase, PositionId } from './schemas'
import { getPlayerPosition } from './getPlayerPosition'

function defaultRoleId(positionsLeftToRight: readonly PositionId[], playerIndex: number, phase: Phase): string {
  const { position, numOfPlayersInPosition, indexFromLeftInPosition } = getPlayerPosition(positionsLeftToRight, playerIndex)
  const usualRole = defaultRoles[phase][position]
  const sharedPositionRule = defaultRoles.inPossessionWhenShared[position]
  if (phase !== 'inPossession' || numOfPlayersInPosition === 1 || !sharedPositionRule) return usualRole

  const oddOneOutIndex = sharedPositionRule.oddOneOut === 'leftmost' ? 0 : numOfPlayersInPosition - 1
  return indexFromLeftInPosition === oddOneOutIndex ? sharedPositionRule.role : usualRole
}

export function defaultRole(positionsLeftToRight: readonly PositionId[], playerIndex: number, phase: Phase): string {
  const roleId = defaultRoleId(positionsLeftToRight, playerIndex, phase)
  const role = roles.find(({ id }) => id === roleId)
  if (!role) {
    throw new RangeError(`No role with the id ${roleId}`)
  }
  return role.name
}
