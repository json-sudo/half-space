import { isPositionFull, type PlayerPosition } from '../../formations/playerPositions'
import type { PositionId } from '../../formations/schemas'
import { isSamePosition } from '../isSamePosition'
import type { FmModePlayer, FmModeTeam } from './fmModePlan'
import { standAt } from './standAt'

function swapInto(team: FmModeTeam, mover: FmModePlayer, target: PlayerPosition): FmModeTeam {
  const occupant = team.players.find(({ position }) => isSamePosition(position, target))
  if (!occupant) {
    throw new RangeError(`No player ${target.indexFromLeft} from the left at ${target.position}`)
  }

  return standAt(
    team,
    new Map([
      [occupant.id, mover.position],
      [mover.id, occupant.position],
    ]),
  )
}

function listOthersFromLeft({ players }: FmModeTeam, positionId: PositionId, mover: FmModePlayer): string[] {
  return players
    .filter(({ id, position }) => id !== mover.id && position.position === positionId)
    .toSorted((first, second) => first.position.indexFromLeft - second.position.indexFromLeft)
    .map(({ id }) => id)
}

function numberFromLeft(positionId: PositionId, playerIds: readonly string[]): [string, PlayerPosition][] {
  return playerIds.map((playerId, indexFromLeft) => [playerId, { position: positionId, indexFromLeft }])
}

function joinAt(team: FmModeTeam, mover: FmModePlayer, { position, indexFromLeft }: PlayerPosition): FmModeTeam {
  const others = listOthersFromLeft(team, position, mover)
  if (!Number.isInteger(indexFromLeft) || indexFromLeft < 0 || indexFromLeft > others.length) {
    throw new RangeError(`Nobody can join ${indexFromLeft} from the left at ${position}`)
  }
  const joined = [...others.slice(0, indexFromLeft), mover.id, ...others.slice(indexFromLeft)]
  const leftBehind = mover.position.position === position ? [] : listOthersFromLeft(team, mover.position.position, mover)

  return standAt(team, new Map([...numberFromLeft(position, joined), ...numberFromLeft(mover.position.position, leftBehind)]))
}

export function movePlayerInTeam(team: FmModeTeam, mover: FmModePlayer, target: PlayerPosition): FmModeTeam {
  const teamPositions = team.players.map(({ position }) => position)

  return isPositionFull(teamPositions, target.position) ? swapInto(team, mover, target) : joinAt(team, mover, target)
}
