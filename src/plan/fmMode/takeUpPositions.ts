import type { PlayerPosition } from '../../formations/playerPositions'
import type { FmModeTeam } from './fmModePlan'

export function takeUpPositions(team: FmModeTeam, positions: ReadonlyMap<string, PlayerPosition>): FmModeTeam {
  return { ...team, players: team.players.map((player) => ({ ...player, position: positions.get(player.id) ?? player.position })) }
}
