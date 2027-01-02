import { getStartingCoordinates, type PitchCoordinates } from '../../formations/startingCoordinates'
import { getPositionLabel } from '../../formations/positionNames'
import { sortInVisitingOrder } from '../sortInVisitingOrder'
import type { TeamId } from '../teamId'
import { getTeamPhase, listTeamPositions, type FmModePlan, type FmModePlayer } from './fmModePlan'

export type FmModePlayerOnPitch = FmModePlayer & { coordinates: PitchCoordinates; label: string }

export function getMyPlayers(plan: FmModePlan): FmModePlayerOnPitch[] {
  const teamPositions = listTeamPositions(plan.myTeam)
  const phase = getTeamPhase(plan, 'myTeam')

  return plan.myTeam.players.map((player) => ({
    ...player,
    coordinates: getStartingCoordinates(teamPositions, player.position, phase),
    label: getPositionLabel(teamPositions, player.position, 'fm'),
  }))
}

export function listVisitingOrder({ isOpponentOn, myTeam, opponent }: FmModePlan): string[] {
  const teams = isOpponentOn ? [myTeam, opponent] : [myTeam]

  return teams.flatMap(({ players }) => sortInVisitingOrder(players)).map(({ id }) => id)
}

export function getAttackingTeam({ myTeamPhase }: FmModePlan): TeamId {
  return myTeamPhase === 'inPossession' ? 'myTeam' : 'opponent'
}
