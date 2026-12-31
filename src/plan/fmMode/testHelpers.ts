import { getPlayerRole } from '../../formations/playerRole'
import type { Phase } from '../../formations/schemas'
import type { TeamId } from '../teamId'
import { createFmModePlan, listTeamPositions, type FmModePlan, type FmModePlayer } from './fmModePlan'

export function newPlan(settings: Partial<FmModePlan> = {}): FmModePlan {
  return { ...createFmModePlan(), ...settings }
}

export function findPlayer({ myTeam, opponent }: FmModePlan, playerId: string): FmModePlayer | undefined {
  return [...myTeam.players, ...opponent.players].find(({ id }) => id === playerId)
}

export function playedRoles({ myTeam, opponent }: FmModePlan, playerId: string): Record<Phase, string> {
  const team = [myTeam, opponent].find(({ players }) => players.some(({ id }) => id === playerId))!
  const { position, chosenRoleIds } = team.players.find(({ id }) => id === playerId)!
  const roleIn = (phase: Phase) => getPlayerRole(listTeamPositions(team), position, phase, chosenRoleIds[phase] ?? undefined).id

  return { inPossession: roleIn('inPossession'), outOfPossession: roleIn('outOfPossession') }
}

export function listIdsAt(plan: FmModePlan, teamId: TeamId, positionId: string): string[] {
  return plan[teamId].players
    .filter(({ position }) => position.position === positionId)
    .toSorted((first, second) => first.position.indexFromLeft - second.position.indexFromLeft)
    .map(({ id }) => id)
}
