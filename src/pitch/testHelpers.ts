import type { ComponentProps } from 'react'
import type { Pitch, PitchBall } from './Pitch'

export const centreBall: PitchBall = { coordinates: { x: 50, y: 50 }, zone: { strip: 'centre', third: 'middle' } }

type PitchProps = Omit<ComponentProps<typeof Pitch>, 'ref'>

export function makePitchProps(overrides: Partial<PitchProps> = {}): PitchProps {
  return {
    players: [],
    ball: null,
    attackingTeam: 'myTeam',
    visitingOrder: [],
    selectedId: null,
    move: null,
    lastMovedId: null,
    onSelect: () => undefined,
    onOpen: () => undefined,
    onVisit: () => undefined,
    ...overrides,
  }
}

export function findPart(container: Element, selector: string): Element {
  const part = container.querySelector(selector)
  if (!part) {
    throw new Error(`Nothing on the pitch matches ${selector}`)
  }
  return part
}
