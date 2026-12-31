import type { Target } from '../assignPositions'
import type { TeamId } from '../teamId'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'
import type { Side } from './teamCoordinates'

export function getOtherTeamId(teamId: TeamId): TeamId {
  return teamId === 'myTeam' ? 'opponent' : 'myTeam'
}

export function getSide({ attackingTeam }: NormalModePlan, teamId: TeamId): Side {
  return { isDefending: teamId !== attackingTeam }
}

export function sendToBench(player: NormalModePlayer): NormalModePlayer {
  return { ...player, position: null, coordinates: null, isMovedByUser: false }
}

export function standAt(player: NormalModePlayer, { position, coordinates }: Target): NormalModePlayer {
  return { ...player, position, coordinates, isMovedByUser: false }
}

export function listPlayers({ goalkeeper, starters, subs }: NormalModeTeam): NormalModePlayer[] {
  return [goalkeeper, ...starters, ...subs]
}

export function listPlayerIds(team: NormalModeTeam): string[] {
  return listPlayers(team).map(({ id }) => id)
}

export function mapPlayers(
  { formationId, goalkeeper, starters, subs }: NormalModeTeam,
  update: (player: NormalModePlayer) => NormalModePlayer,
): NormalModeTeam {
  return { formationId, goalkeeper: update(goalkeeper), starters: starters.map(update), subs: subs.map(update) }
}

export function updateTeams(plan: NormalModePlan, update: (team: NormalModeTeam, teamId: TeamId) => NormalModeTeam): NormalModePlan {
  return { ...plan, myTeam: update(plan.myTeam, 'myTeam'), opponent: update(plan.opponent, 'opponent') }
}

export function updatePlayer(plan: NormalModePlan, playerId: string, update: (player: NormalModePlayer) => NormalModePlayer): NormalModePlan {
  const allPlayers = [plan.myTeam, plan.opponent].flatMap(listPlayers)
  if (!allPlayers.some(({ id }) => id === playerId)) {
    throw new RangeError(`No player with the id ${playerId}`)
  }

  return updateTeams(plan, (team) => mapPlayers(team, (player) => (player.id === playerId ? update(player) : player)))
}
