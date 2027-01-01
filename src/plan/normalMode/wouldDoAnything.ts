import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { hasSameContents } from '../keepIfUnchanged'
import type { NormalModeChange } from './normalModeChange'
import type { NormalModePlan, NormalModeTeam } from './normalModePlan'
import { listSwitchedOnPlayers } from './normalModePlanQueries'
import { normalModePlanReducer } from './normalModePlanReducer'

// Moving out and back can leave a rounding error, which nobody can see
const ROUNDING_STEPS_PER_COORDINATE = 1e6

function roundOff(coordinate: number): number {
  return Math.round(coordinate * ROUNDING_STEPS_PER_COORDINATE) / ROUNDING_STEPS_PER_COORDINATE
}

function asShown({ x, y }: PitchCoordinates): PitchCoordinates {
  return { x: roundOff(x), y: roundOff(y) }
}

function showTeam(team: NormalModeTeam, plan: NormalModePlan) {
  const players = listSwitchedOnPlayers(team, plan).map(({ name, position, coordinates }) => ({
    name,
    position,
    coordinates: coordinates && asShown(coordinates),
  }))

  return { formationId: team.formationId, players }
}

function listWhatShows(plan: NormalModePlan) {
  const teams = plan.isOpponentOn ? [plan.myTeam, plan.opponent] : [plan.myTeam]

  return { ball: asShown(plan.ball), teams: teams.map((team) => showTeam(team, plan)) }
}

export function wouldDoAnything(plan: NormalModePlan, change: Extract<NormalModeChange, { type: 'clear' | 'reset' }>): boolean {
  return !hasSameContents(listWhatShows(plan), listWhatShows(normalModePlanReducer(plan, change)))
}
