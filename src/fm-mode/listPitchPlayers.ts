import { getSpokenPosition } from '../formations/positionNames'
import type { PitchPlayer } from '../pitch/Player'
import { listTeamPositions, type FmModePlan } from '../plan/fmMode/fmModePlan'
import { getMyPlayers } from '../plan/fmMode/fmModePlanQueries'
import { findZone } from '../plan/zones'

export function listPitchPlayers(plan: FmModePlan): PitchPlayer[] {
  const teamPositions = listTeamPositions(plan.myTeam)

  return getMyPlayers(plan).map(({ id, position, coordinates, label, name }) => ({
    id,
    team: 'myTeam',
    isGoalkeeper: position.position === 'GK',
    label,
    name,
    spokenPosition: getSpokenPosition(teamPositions, position, 'fm'),
    coordinates,
    zone: findZone(coordinates),
  }))
}
