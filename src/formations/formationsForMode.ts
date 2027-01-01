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

export function getFormationName(mode: Mode, formationId: string): string {
  const formation = getFormationsForMode(mode).find(({ id }) => id === formationId)
  if (!formation) {
    throw new Error(`No formation ${formationId} in ${mode} mode`)
  }

  return formation.name
}
