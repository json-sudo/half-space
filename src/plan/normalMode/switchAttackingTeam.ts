import { assignPositions, type Target } from '../assignPositions'
import type { TeamId } from '../teamId'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'
import { areBothTeamsOnPitch, isOnPitch, isSwap } from './normalModePlanQueries'
import { preventOverlaps } from './overlapPrevention'
import { listPlayersToAssign } from './startingPositions'
import { getGoalkeeperCoordinates, getOutfieldCoordinates, moveToOtherEnd, type Side } from './teamCoordinates'
import { getOtherTeamId, getSide, listPlayerIds, mapPlayers, sendToBench, standAt, updateTeams } from './teamUpdates'

function changeEnds(plan: NormalModePlan): NormalModePlan {
  return updateTeams(plan, (team) =>
    mapPlayers(team, (player) => (player.coordinates ? { ...player, coordinates: moveToOtherEnd(player.coordinates) } : player)),
  )
}

// A team built by hand has no positions, only the coordinates its players stand on
function listTargets(source: NormalModeTeam, sourceSide: Side): readonly Target[] {
  if (source.formationId) return getOutfieldCoordinates(source.formationId, sourceSide)

  return source.starters.filter(isOnPitch).map(({ coordinates }) => ({ position: null, coordinates }))
}

function takeOverStarters(team: NormalModeTeam, targets: readonly Target[], side: Side): NormalModePlayer[] {
  // The two teams face opposite ways, so turning the targets measures each team from its own side
  const turnedTargets = targets.map((target) => ({ ...target, coordinates: moveToOtherEnd(target.coordinates) }))
  const assigned = assignPositions(listPlayersToAssign(team, side), turnedTargets)

  return team.starters.flatMap((player, playerIndex) =>
    targets.filter((_, targetIndex) => targetIndex === assigned[playerIndex]).map((target) => standAt(player, target)),
  )
}

function takeOverGoalkeeper(goalkeeper: NormalModePlayer, source: NormalModeTeam, newSide: Side): NormalModePlayer {
  if (!goalkeeper.coordinates) return goalkeeper

  const goal = getGoalkeeperCoordinates(newSide)
  if (source.formationId) return standAt(goalkeeper, goal)

  return standAt(goalkeeper, { position: null, coordinates: source.goalkeeper.coordinates ?? goal.coordinates })
}

function takeOver(plan: NormalModePlan, teamId: TeamId): NormalModeTeam {
  const team = plan[teamId]
  const sourceId = getOtherTeamId(teamId)
  const source = plan[sourceId]
  const side = getSide(plan, teamId)
  const sourceSide = getSide(plan, sourceId)

  return {
    formationId: source.formationId,
    goalkeeper: takeOverGoalkeeper(team.goalkeeper, source, sourceSide),
    starters: takeOverStarters(team, listTargets(source, sourceSide), side),
    subs: team.subs.map(sendToBench),
  }
}

export function switchAttackingTeam(plan: NormalModePlan): NormalModePlan {
  const attackingTeam = getOtherTeamId(plan.attackingTeam)
  if (!areBothTeamsOnPitch(plan)) return { ...changeEnds(plan), attackingTeam }
  if (!isSwap(plan)) return plan

  const swapped = { ...plan, attackingTeam, myTeam: takeOver(plan, 'myTeam'), opponent: takeOver(plan, 'opponent') }
  const movedByAppIds = [swapped.myTeam, swapped.opponent].flatMap(listPlayerIds)

  return preventOverlaps(swapped, movedByAppIds)
}
