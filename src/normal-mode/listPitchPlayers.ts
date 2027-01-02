import type { PlayerPosition } from '../formations/playerPositions'
import { getPositionLabel, getSpokenPosition } from '../formations/positionNames'
import type { PitchPlayer } from '../pitch/Player'
import type { NormalModePlan, NormalModeTeam } from '../plan/normalMode/normalModePlan'
import { findZoneInPlan, getPlayersOnPitch, type PlayerOnPitch } from '../plan/normalMode/normalModePlanQueries'
import type { TeamId } from '../plan/teamId'

function getLabel(team: NormalModeTeam, teamPositions: readonly PlayerPosition[], { id, position }: PlayerOnPitch): string {
  const subIndex = team.subs.findIndex((sub) => sub.id === id)
  if (subIndex >= 0) return `S${subIndex + 1}`
  if (!position) return ''

  return getPositionLabel(teamPositions, position, 'normal')
}

function listTeam(plan: NormalModePlan, teamId: TeamId, teamOnPitch: readonly PlayerOnPitch[]): PitchPlayer[] {
  const team = plan[teamId]
  const subGoalkeeperId = plan.hasSubGoalkeeper ? team.subs[0]?.id : undefined
  const teamPositions = teamOnPitch.flatMap((player) => player.position ?? [])

  return teamOnPitch.map((player) => ({
    id: player.id,
    team: teamId,
    isGoalkeeper: player.id === team.goalkeeper.id || player.id === subGoalkeeperId,
    label: getLabel(team, teamPositions, player),
    name: player.name,
    spokenPosition: player.position ? getSpokenPosition(teamPositions, player.position, 'normal') : null,
    coordinates: player.coordinates,
    zone: findZoneInPlan(plan, player.coordinates),
  }))
}

export function listPitchPlayers(plan: NormalModePlan): PitchPlayer[] {
  const { myTeam, opponent } = getPlayersOnPitch(plan)

  return [...listTeam(plan, 'myTeam', myTeam), ...listTeam(plan, 'opponent', opponent)]
}
