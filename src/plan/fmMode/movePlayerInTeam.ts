import { isPositionFull, type PlayerPosition } from '../../formations/playerPositions'
import type { PositionId } from '../../formations/schemas'
import { isSamePosition } from '../isSamePosition'
import { listTeamPositions, type FmModePlayer, type FmModeTeam } from './fmModePlan'
import { forgetSwaps, swapPlayers } from './playerSwap'
import { takeUpPositions } from './takeUpPositions'

function findPlayerAt(team: FmModeTeam, target: PlayerPosition): FmModePlayer {
  const found = team.players.find(({ position }) => isSamePosition(position, target))
  if (!found) {
    throw new RangeError(`No player ${target.indexFromLeft} from the left at ${target.position}`)
  }

  return found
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

  return takeUpPositions(team, new Map([...numberFromLeft(position, joined), ...numberFromLeft(mover.position.position, leftBehind)]))
}

export function movePlayerInTeam(team: FmModeTeam, mover: FmModePlayer, target: PlayerPosition): FmModeTeam {
  if (isSamePosition(mover.position, target)) return team
  if (isPositionFull(listTeamPositions(team), target.position)) return swapPlayers(team, mover, findPlayerAt(team, target))

  return joinAt(forgetSwaps(team, [mover]), mover, target)
}
