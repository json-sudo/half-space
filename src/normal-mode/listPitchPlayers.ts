import { getPositionLabel } from '../formations/positionNames'
import type { PitchPlayer } from '../pitch/Player'
import type { NormalModePlan, NormalModeTeam } from '../plan/normalMode/normalModePlan'
import { getPlayersOnPitch, type PlayerOnPitch } from '../plan/normalMode/normalModePlanQueries'
import type { TeamId } from '../plan/teamId'

function getLabel(team: NormalModeTeam, teamOnPitch: readonly PlayerOnPitch[], { id, position }: PlayerOnPitch): string {
  const subIndex = team.subs.findIndex((sub) => sub.id === id)
  if (subIndex >= 0) return `S${subIndex + 1}`
  if (!position) return ''

  const teamPositions = teamOnPitch.flatMap((player) => player.position ?? [])

  return getPositionLabel(teamPositions, position, 'normal')
}

function listTeam(plan: NormalModePlan, teamId: TeamId, teamOnPitch: readonly PlayerOnPitch[]): PitchPlayer[] {
  const team = plan[teamId]
  const subGoalkeeperId = plan.hasSubGoalkeeper ? team.subs[0]?.id : undefined

  return teamOnPitch.map((player) => ({
    id: player.id,
    team: teamId,
    isGoalkeeper: player.id === team.goalkeeper.id || player.id === subGoalkeeperId,
    label: getLabel(team, teamOnPitch, player),
    name: player.name,
    coordinates: player.coordinates,
  }))
}

export function listPitchPlayers(plan: NormalModePlan): PitchPlayer[] {
  const { myTeam, opponent } = getPlayersOnPitch(plan)

  return [...listTeam(plan, 'myTeam', myTeam), ...listTeam(plan, 'opponent', opponent)]
}
