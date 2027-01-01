import { compareFromDefenceUp, type PlayerPosition } from '../formations/playerPositions'

export function sortInVisitingOrder<Player extends { position: PlayerPosition | null }>(players: readonly Player[]): Player[] {
  return players.toSorted((first, second) => {
    if (first.position && second.position) return compareFromDefenceUp(first.position, second.position)

    return Number(first.position === null) - Number(second.position === null)
  })
}
