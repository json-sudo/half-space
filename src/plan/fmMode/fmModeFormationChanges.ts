import { getFormationPositions } from '../../formations/playerPositions'
import type { Phase } from '../../formations/schemas'
import { getStartingCoordinates } from '../../formations/startingCoordinates'
import { assignPositions } from '../assignPositions'
import type { TeamId } from '../teamId'
import { createTeam, getTeamPhase, listTeamPositions, type FmModePlan, type FmModeTeam } from './fmModePlan'
import { forgetSwaps } from './playerSwap'
import { takeUpPositions } from './takeUpPositions'

function listOutfieldTargets(formationId: string, phase: Phase) {
  const teamPositions = getFormationPositions(formationId, { hasGoalkeeper: true })

  return teamPositions
    .filter(({ position }) => position !== 'GK')
    .map((position) => ({ position, coordinates: getStartingCoordinates(teamPositions, position, phase) }))
}

function takeUpFormation(team: FmModeTeam, formationId: string, phase: Phase): FmModeTeam {
  const teamPositions = listTeamPositions(team)
  const outfield = team.players
    .filter(({ position }) => position.position !== 'GK')
    .map((player) => ({ player, position: player.position, measuredFrom: getStartingCoordinates(teamPositions, player.position, phase) }))
  const assigned = assignPositions(outfield, listOutfieldTargets(formationId, phase))
  const positions = new Map(assigned.map(({ player, target }) => [player.id, target.position] as const))

  return { ...forgetSwaps(takeUpPositions(team, positions), team.players), formationId }
}

export function chooseFormation(plan: FmModePlan, { teamId, formationId }: { teamId: TeamId; formationId: string }): FmModePlan {
  return { ...plan, [teamId]: takeUpFormation(plan[teamId], formationId, getTeamPhase(plan, teamId)) }
}

export function resetPlan(plan: FmModePlan): FmModePlan {
  return {
    ...plan,
    myTeam: createTeam('myTeam', plan.myTeam.formationId),
    opponent: createTeam('opponent', plan.opponent.formationId),
  }
}
