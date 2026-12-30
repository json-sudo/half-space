import { formations } from './data'
import type { PositionId } from './schemas'

export type Mode = 'normal' | 'fm'

export type ModeFormation = {
  id: string
  name: string
  outfieldPositions: readonly PositionId[]
}

export function getFormationsForMode(mode: Mode): ModeFormation[] {
  return formations.flatMap(({ id, names, outfieldPositions }) => {
    const name = names[mode]

    return name === undefined ? [] : [{ id, name, outfieldPositions }]
  })
}
