import type { PositionId } from './schemas'

export function withGoalkeeper(outfieldPositions: readonly PositionId[]): PositionId[] {
  return ['GK', ...outfieldPositions]
}
