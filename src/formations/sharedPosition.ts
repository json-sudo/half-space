import type { PositionId } from './schemas'

export type SharedPosition = {
  position: PositionId
  count: number
  fromLeft: number
}

export function sharedPosition(
  positionsLeftToRight: readonly PositionId[],
  playerIndex: number,
): SharedPosition {
  const position = positionsLeftToRight[playerIndex]
  if (position === undefined) {
    throw new RangeError(
      `No player at index ${playerIndex} in a team of ${positionsLeftToRight.length}`,
    )
  }

  return {
    position,
    count: positionsLeftToRight.filter((other) => other === position).length,
    fromLeft: positionsLeftToRight.slice(0, playerIndex).filter((other) => other === position)
      .length,
  }
}
