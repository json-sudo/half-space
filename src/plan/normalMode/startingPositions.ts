import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { AssignablePlayer } from '../assignPositions'
import { isSamePosition } from '../isSamePosition'
import type { NormalModePlayer, NormalModeTeam } from './normalModePlan'
import { getOutfieldCoordinates, type Side } from './teamCoordinates'

export function createStartFinder(team: NormalModeTeam, side: Side) {
  const outfield = team.formationId ? getOutfieldCoordinates(team.formationId, side) : []

  return ({ position }: NormalModePlayer): PitchCoordinates | null =>
    outfield.find((current) => position !== null && isSamePosition(current.position, position))?.coordinates ?? null
}

// A player with a position counts as standing on its starting coordinates, however far the user has moved them
export function listPlayersToAssign(team: NormalModeTeam, side: Side): AssignablePlayer<NormalModePlayer>[] {
  const findStart = createStartFinder(team, side)

  return team.starters.map((player) => ({ player, position: player.position, measuredFrom: findStart(player) ?? player.coordinates }))
}
