import { getFormationPositions } from '../../formations/playerPositions'
import type { Phase } from '../../formations/schemas'
import { getStartingCoordinates } from '../../formations/startingCoordinates'
import { assignPositions } from '../assignPositions'
import type { TeamId } from '../teamId'
import { createTeam, getTeamPhase, type FmModePlan, type FmModeTeam } from './fmModePlan'
import { removeUnavailableRoles } from './roleAvailability'
import { standAt } from './standAt'

function listOutfieldTargets(formationId: string, phase: Phase) {
  const teamPositions = getFormationPositions(formationId, { hasGoalkeeper: true })

  return teamPositions
    .filter(({ position }) => position !== 'GK')
    .map((position) => ({ position, coordinates: getStartingCoordinates(teamPositions, position, phase) }))
}

function takeUpFormation(team: FmModeTeam, formationId: string, phase: Phase): FmModeTeam {
  const teamPositions = team.players.map(({ position }) => position)
  const outfield = team.players.filter(({ position }) => position.position !== 'GK')
  const targets = listOutfieldTargets(formationId, phase)
  const assigned = assignPositions(
    outfield.map(({ position }) => ({ position, measuredFrom: getStartingCoordinates(teamPositions, position, phase) })),
    targets,
  )
  const positions = new Map(
    outfield.flatMap(({ id }, playerIndex) =>
      targets.filter((_, targetIndex) => targetIndex === assigned[playerIndex]).map(({ position }) => [id, position] as const),
    ),
  )

  return removeUnavailableRoles({ ...standAt(team, positions), formationId })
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
