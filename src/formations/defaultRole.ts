import { defaultRoles } from './data'
import type { Phase, PositionId } from './schemas'
import { sharedPosition } from './sharedPosition'

export function defaultRole(
  positionsLeftToRight: readonly PositionId[],
  playerIndex: number,
  phase: Phase,
): string {
  const { position, count, fromLeft } = sharedPosition(positionsLeftToRight, playerIndex)
  const usualRole = defaultRoles[phase][position]
  const shared = defaultRoles.sharedInPossession[position]
  if (phase !== 'inPossession' || count === 1 || !shared) return usualRole

  const changedPlayer = shared.side === 'left' ? 0 : count - 1
  return fromLeft === changedPlayer ? shared.role : usualRole
}
