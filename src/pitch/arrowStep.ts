import type { PitchMetres } from '../plan/pitchMeasurements'

const STEP_METRES = 2
const LONG_STEP_METRES = 10

export type Direction = 'up' | 'down' | 'left' | 'right'

// The pitch is always upright, so up the screen is further along it
const DIRECTIONS: Record<Direction, PitchMetres> = {
  up: { across: 0, along: 1 },
  down: { across: 0, along: -1 },
  left: { across: -1, along: 0 },
  right: { across: 1, along: 0 },
}

const DIRECTIONS_BY_KEY = new Map<string, Direction>([
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
])

export function stepTowards(direction: Direction, metres = STEP_METRES): PitchMetres {
  const { across, along } = DIRECTIONS[direction]

  return { across: across * metres, along: along * metres }
}

export function readKeyStep({ key, shiftKey }: Pick<KeyboardEvent, 'key' | 'shiftKey'>): PitchMetres | null {
  const direction = DIRECTIONS_BY_KEY.get(key)

  return direction ? stepTowards(direction, shiftKey ? LONG_STEP_METRES : STEP_METRES) : null
}
