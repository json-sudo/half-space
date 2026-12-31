import { getFormationsForMode } from '../../formations/formationsForMode'
import { assignPositions } from '../assignPositions'
import type { TeamId } from '../teamId'
import { CENTRE_SPOT, createNormalModePlan, type NormalModePlan, type NormalModePlayer, type NormalModeTeam } from './normalModePlan'
import { canReset } from './normalModePlanQueries'
import { preventOverlaps } from './overlapPrevention'
import { createStartFinder, listPlayersToAssign } from './startingPositions'
import { getGoalkeeperCoordinates, getOutfieldCoordinates, type Side } from './teamCoordinates'
import { getOtherTeamId, getSide, listPlayerIds, sendToBench, standAt, updateTeams } from './teamUpdates'

function assignStarters(team: NormalModeTeam, formationId: string, side: Side): NormalModePlayer[] {
  const outfield = getOutfieldCoordinates(formationId, side)
  const assigned = assignPositions(listPlayersToAssign(team, side), outfield)

  return team.starters.flatMap((player, playerIndex) =>
    outfield.filter((_, targetIndex) => targetIndex === assigned[playerIndex]).map((target) => standAt(player, target)),
  )
}

function standInFormation(plan: NormalModePlan, { teamId, formationId }: { teamId: TeamId; formationId: string }): NormalModeTeam {
  if (!getFormationsForMode('normal').some(({ id }) => id === formationId)) {
    throw new RangeError(`No Normal mode formation with the id ${formationId}`)
  }
  const team = plan[teamId]
  const side = getSide(plan, teamId)

  return {
    formationId,
    goalkeeper: plan.hasGoalkeepers ? standAt(team.goalkeeper, getGoalkeeperCoordinates(side)) : team.goalkeeper,
    starters: assignStarters(team, formationId, side),
    subs: team.subs.map(sendToBench),
  }
}

// Defenders who made room for the old attacking formation start again, unless the user has moved them since
function returnDefenders(plan: NormalModePlan): NormalModePlan {
  const teamId = getOtherTeamId(plan.attackingTeam)
  const team = plan[teamId]
  const findStart = createStartFinder(team, { isDefending: true })
  const starters = team.starters.map((player) =>
    player.isMovedByUser ? player : { ...player, coordinates: findStart(player) ?? player.coordinates },
  )

  return { ...plan, [teamId]: { ...team, starters } }
}

export function chooseFormation(plan: NormalModePlan, choice: { teamId: TeamId; formationId: string }): NormalModePlan {
  const { teamId } = choice
  const chosen = { ...plan, [teamId]: standInFormation(plan, choice) }
  const readyPlan = teamId === plan.attackingTeam ? returnDefenders(chosen) : chosen

  return preventOverlaps(readyPlan, listPlayerIds(readyPlan[teamId]))
}

export function resetPlan(plan: NormalModePlan): NormalModePlan {
  if (!canReset(plan)) return plan

  const restored = updateTeams(plan, (team, teamId) =>
    team.formationId ? standInFormation(plan, { teamId, formationId: team.formationId }) : { ...team, subs: team.subs.map(sendToBench) },
  )

  return preventOverlaps({ ...restored, ball: CENTRE_SPOT }, [restored.myTeam, restored.opponent].flatMap(listPlayerIds))
}

export function clearPlan(plan: NormalModePlan): NormalModePlan {
  const { ball, myTeam, opponent } = createNormalModePlan(plan)

  return { ...plan, ball, myTeam, opponent }
}
