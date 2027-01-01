import { compareFromDefenceUp } from '../../formations/playerPositions'
import { hasSameContents } from '../keepIfUnchanged'
import type { FmModePlan } from './fmModePlan'
import { fmModePlanReducer } from './fmModePlanReducer'

function listWhatShows({ isOpponentOn, myTeam, opponent }: FmModePlan) {
  const teams = isOpponentOn ? [myTeam, opponent] : [myTeam]

  return teams.map(({ players }) =>
    players
      .toSorted((first, second) => compareFromDefenceUp(first.position, second.position))
      .map(({ position, name, chosenRoleIds }) => ({ position, name, chosenRoleIds })),
  )
}

export function wouldResetDoAnything(plan: FmModePlan): boolean {
  return !hasSameContents(listWhatShows(plan), listWhatShows(fmModePlanReducer(plan, { type: 'reset' })))
}
