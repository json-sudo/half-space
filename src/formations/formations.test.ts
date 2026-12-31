import { describe, expect, it } from 'vitest'
import { formations, positions } from './data'
import { getFormationsForMode } from './formationsForMode'
import type { PositionId } from './schemas'

const fmFormations = getFormationsForMode('fm')
const normalModeFormations = getFormationsForMode('normal')
const fmNames = fmFormations.map((formation) => formation.name)
const normalModeNames = normalModeFormations.map((formation) => formation.name)

function countOf(outfieldPositions: PositionId[], wanted: PositionId): number {
  return outfieldPositions.filter((id) => id === wanted).length
}

function idFor(fmName: string): string {
  return fmName.toLowerCase().replaceAll(/[()]/g, '').replaceAll(' ', '-')
}

describe('formations', () => {
  it('gives every formation a unique id made from its FM mode name', () => {
    expect(new Set(formations.map((formation) => formation.id)).size).toBe(52)
    for (const { id, names } of formations) {
      expect(id).toBe(idFor(names.fm))
    }
  })

  it('offers 52 in FM mode and 18 in Normal mode', () => {
    expect(new Set(fmNames).size).toBe(52)
    expect(fmNames).toHaveLength(52)
    expect(new Set(normalModeNames).size).toBe(18)
    expect(normalModeNames).toHaveLength(18)
  })

  it('has 10 outfield players in every formation', () => {
    for (const formation of formations) {
      expect(formation.outfieldPositions).toHaveLength(10)
      expect(formation.outfieldPositions).not.toContain('GK')
    }
  })

  it('shares positions only between 5-2-2-1 and 3-4-3 narrow', () => {
    const namesByShape = new Map<string, string[]>()
    for (const formation of formations) {
      const shape = formation.outfieldPositions.toSorted().join()
      namesByShape.set(shape, [...(namesByShape.get(shape) ?? []), formation.names.fm])
    }

    const shared = [...namesByShape.values()].filter((names) => names.length > 1)

    expect(shared.map((names) => names.toSorted())).toEqual([['3-4-3 narrow', '5-2-2-1']])
  })

  it('calls 3-4-3 narrow 3-4-2-1 in Normal mode, and every other formation by one name', () => {
    const fmNameById = new Map(fmFormations.map(({ id, name }) => [id, name]))

    const renamed = normalModeFormations
      .filter(({ id, name }) => name !== fmNameById.get(id))
      .map(({ id, name }) => ({ fm: fmNameById.get(id), normal: name }))

    expect(renamed).toEqual([{ fm: '3-4-3 narrow', normal: '3-4-2-1' }])
  })

  it('uses wing backs and no full backs with 5 defenders', () => {
    const backFives = formations.filter((formation) => formation.outfieldPositions.filter((id) => positions[id].line === 'defence').length === 5)

    expect(backFives.length).toBeGreaterThan(0)
    for (const { outfieldPositions } of backFives) {
      expect([countOf(outfieldPositions, 'WBL'), countOf(outfieldPositions, 'WBR')]).toEqual([1, 1])
      expect([countOf(outfieldPositions, 'DL'), countOf(outfieldPositions, 'DR')]).toEqual([0, 0])
    }
  })

  it('never shows "wide" or an FM27 internal name', () => {
    for (const name of [...fmNames, ...normalModeNames]) {
      expect(name).not.toMatch(/wide|asymmetric|\d{3}/i)
    }
  })

  it('shows "narrow" in FM mode only', () => {
    expect(fmNames.some((name) => name.endsWith(' narrow'))).toBe(true)
    for (const name of normalModeNames) {
      expect(name).not.toMatch(/narrow/i)
    }
  })
})
