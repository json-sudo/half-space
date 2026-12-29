import { positions } from './data'
import type { Phase, PositionId } from './schemas'
import { sharedPosition, type SharedPosition } from './sharedPosition'

export type Place = {
  width: number
  height: number
}

const takesExceptionHeight: Partial<
  Record<PositionId, (count: number, defenders: number) => boolean>
> = {
  DC: (count) => count === 3,
  DM: (_count, defenders) => defenders === 4,
  AMC: (count) => count === 1,
}

function heightFor({ position, count }: SharedPosition, defenders: number, phase: Phase): number {
  const { heights } = positions[position]
  const isException =
    phase === 'outOfPossession' && takesExceptionHeight[position]?.(count, defenders)

  return isException ? (heights.outOfPossessionException ?? heights[phase]) : heights[phase]
}

function widthFor({ position, count, fromLeft }: SharedPosition): number {
  const { widths } = positions[position]
  const width = [widths[1], widths[2], widths[3]][count - 1]?.[fromLeft]
  if (width === undefined) {
    throw new RangeError(`No width for ${count} players at ${position}`)
  }
  return width
}

export function startingPlaces(positionsLeftToRight: readonly PositionId[], phase: Phase): Place[] {
  const defenders = positionsLeftToRight.filter(
    (position) => position !== 'GK' && positions[position].line === 'defence',
  ).length

  return positionsLeftToRight.map((_, playerIndex) => {
    const shared = sharedPosition(positionsLeftToRight, playerIndex)
    return { width: widthFor(shared), height: heightFor(shared, defenders, phase) }
  })
}
