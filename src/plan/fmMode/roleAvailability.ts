import type { PlayerPosition } from '../../formations/playerPositions'
import { getAllowedRoles } from '../../formations/playerRole'
import type { Phase } from '../../formations/schemas'
import type { FmModeTeam } from './fmModePlan'

export function isRoleAllowed(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase, roleId: string): boolean {
  return getAllowedRoles(teamPositions, player, phase).some(({ id }) => id === roleId)
}

export function removeUnavailableRoles(team: FmModeTeam): FmModeTeam {
  const teamPositions = team.players.map(({ position }) => position)
  const players = team.players.map((player) => {
    const keepIfAllowed = (phase: Phase) => {
      const roleId = player.chosenRoleIds[phase]

      return roleId !== null && isRoleAllowed(teamPositions, player.position, phase, roleId) ? roleId : null
    }

    return { ...player, chosenRoleIds: { inPossession: keepIfAllowed('inPossession'), outOfPossession: keepIfAllowed('outOfPossession') } }
  })

  return { ...team, players }
}
