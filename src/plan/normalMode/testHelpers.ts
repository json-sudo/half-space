import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { TeamId } from '../teamId'
import { createNormalModePlan, type NormalModePlan, type NormalModePlayer } from './normalModePlan'
import { updatePlayer } from './teamUpdates'

export function newPlan(settings: Partial<NormalModePlan> = {}): NormalModePlan {
  return { ...createNormalModePlan({ isOpponentOn: true }), ...settings }
}

export function findPlayer({ myTeam, opponent }: NormalModePlan, playerId: string): NormalModePlayer | undefined {
  return [myTeam, opponent].flatMap(({ goalkeeper, starters, subs }) => [goalkeeper, ...starters, ...subs]).find(({ id }) => id === playerId)
}

export function withFormationId(plan: NormalModePlan, teamId: TeamId, formationId: string): NormalModePlan {
  return { ...plan, [teamId]: { ...plan[teamId], formationId } }
}

export function withPlayerAt(plan: NormalModePlan, playerId: string, coordinates: PitchCoordinates, isMovedByUser = false): NormalModePlan {
  return updatePlayer(plan, playerId, (player) => ({ ...player, coordinates, isMovedByUser }))
}
