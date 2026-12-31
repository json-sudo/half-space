import type { TeamId } from '../teamId'
import { createFmModePlan, type FmModePlan, type FmModePlayer } from './fmModePlan'

export function newPlan(settings: Partial<FmModePlan> = {}): FmModePlan {
  return { ...createFmModePlan(), ...settings }
}

export function findPlayer({ myTeam, opponent }: FmModePlan, playerId: string): FmModePlayer | undefined {
  return [...myTeam.players, ...opponent.players].find(({ id }) => id === playerId)
}

export function listIdsAt(plan: FmModePlan, teamId: TeamId, positionId: string): string[] {
  return plan[teamId].players
    .filter(({ position }) => position.position === positionId)
    .toSorted((first, second) => first.position.indexFromLeft - second.position.indexFromLeft)
    .map(({ id }) => id)
}
