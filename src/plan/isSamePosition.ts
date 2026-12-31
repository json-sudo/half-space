import type { PlayerPosition } from '../formations/playerPositions'

export function isSamePosition(first: PlayerPosition, second: PlayerPosition): boolean {
  return first.position === second.position && first.indexFromLeft === second.indexFromLeft
}
