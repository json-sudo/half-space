import type { PitchPlayer } from '../pitch/Player'
import type { FmModePlan } from '../plan/fmMode/fmModePlan'
import { getMyPlayers } from '../plan/fmMode/fmModePlanQueries'

export function listPitchPlayers(plan: FmModePlan): PitchPlayer[] {
  return getMyPlayers(plan).map(({ id, position, coordinates, label, name }) => ({
    id,
    team: 'myTeam',
    isGoalkeeper: position.position === 'GK',
    label,
    name,
    coordinates,
  }))
}
