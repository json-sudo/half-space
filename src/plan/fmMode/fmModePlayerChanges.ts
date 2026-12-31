import type { PlayerPosition } from '../../formations/playerPositions'
import { getAllowedRoles } from '../../formations/playerRole'
import type { Phase } from '../../formations/schemas'
import { toPlayerName } from '../playerName'
import type { TeamId } from '../teamId'
import { getTeamPhase, listTeamPositions, type FmModePlan, type FmModePlayer } from './fmModePlan'
import { movePlayerInTeam } from './movePlayerInTeam'

const TEAM_IDS = ['myTeam', 'opponent'] as const

function findPlayer(plan: FmModePlan, playerId: string): { teamId: TeamId; player: FmModePlayer } {
  const found = TEAM_IDS.flatMap((teamId) => plan[teamId].players.map((player) => ({ teamId, player }))).find(({ player }) => player.id === playerId)
  if (!found) {
    throw new RangeError(`No player with the id ${playerId}`)
  }

  return found
}

function updatePlayer(plan: FmModePlan, playerId: string, update: (player: FmModePlayer) => FmModePlayer): FmModePlan {
  const { teamId } = findPlayer(plan, playerId)
  const team = plan[teamId]

  return { ...plan, [teamId]: { ...team, players: team.players.map((player) => (player.id === playerId ? update(player) : player)) } }
}

function isRoleAllowed(teamPositions: readonly PlayerPosition[], player: PlayerPosition, phase: Phase, roleId: string): boolean {
  return getAllowedRoles(teamPositions, player, phase).some(({ id }) => id === roleId)
}

export function namePlayer(plan: FmModePlan, { playerId, typedName }: { playerId: string; typedName: string }): FmModePlan {
  return updatePlayer(plan, playerId, (player) => ({ ...player, name: toPlayerName(typedName) }))
}

export function chooseRole(plan: FmModePlan, { playerId, roleId }: { playerId: string; roleId: string }): FmModePlan {
  const { teamId, player } = findPlayer(plan, playerId)
  const phase = getTeamPhase(plan, teamId)
  if (!isRoleAllowed(listTeamPositions(plan[teamId]), player.position, phase, roleId)) {
    throw new RangeError(`The role ${roleId} is not allowed for ${playerId}`)
  }

  return updatePlayer(plan, playerId, (chosen) => ({ ...chosen, chosenRoleIds: { ...chosen.chosenRoleIds, [phase]: roleId } }))
}

export function setMyTeamPhase(plan: FmModePlan, { myTeamPhase }: { myTeamPhase: Phase }): FmModePlan {
  return { ...plan, myTeamPhase }
}

export function setOpponent(plan: FmModePlan, { isOpponentOn }: { isOpponentOn: boolean }): FmModePlan {
  return { ...plan, isOpponentOn }
}

export function movePlayer(plan: FmModePlan, { playerId, position }: { playerId: string; position: PlayerPosition }): FmModePlan {
  const { teamId, player } = findPlayer(plan, playerId)
  if (player.position.position === 'GK' || position.position === 'GK') return plan

  return { ...plan, [teamId]: movePlayerInTeam(plan[teamId], player, position) }
}
