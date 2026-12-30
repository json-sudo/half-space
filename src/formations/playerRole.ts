import { defaultRoles, roles } from './data'
import { countPlayersSharingPosition, type PlayerPosition } from './playerPositions'
import type { Phase, Role } from './schemas'

export function getAllowedRoles(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase): Role[] {
  const numOfPlayersInPosition = countPlayersSharingPosition(teamPositions, player)
  const isOuterCentreBack = player.position === 'DC' && numOfPlayersInPosition === 3 && player.indexFromLeft !== 1

  return roles.filter((role) => role.phase === phase && role.positions.includes(player.position) && (!role.outerCentreBacksOnly || isOuterCentreBack))
}

function getDefaultRoleId(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase): string {
  const numOfPlayersInPosition = countPlayersSharingPosition(teamPositions, player)
  const usualRoleId = defaultRoles[phase][player.position]
  const sharedPositionRule = defaultRoles.inPossessionWhenShared[player.position]
  if (phase !== 'inPossession' || numOfPlayersInPosition === 1 || !sharedPositionRule) return usualRoleId

  const oddOneOutIndex = sharedPositionRule.oddOneOut === 'leftmost' ? 0 : numOfPlayersInPosition - 1
  return player.indexFromLeft === oddOneOutIndex ? sharedPositionRule.role : usualRoleId
}

function getDefaultRole(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase): Role {
  const defaultRoleId = getDefaultRoleId(teamPositions, player, phase)
  const role = roles.find(({ id }) => id === defaultRoleId)
  if (!role) {
    throw new RangeError(`No role with the id ${defaultRoleId}`)
  }
  return role
}

export function getPlayerRole(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase, chosenRoleId?: string): Role {
  const chosenRole = getAllowedRoles(teamPositions, player, phase).find((role) => role.id === chosenRoleId)

  return chosenRole ?? getDefaultRole(teamPositions, player, phase)
}
