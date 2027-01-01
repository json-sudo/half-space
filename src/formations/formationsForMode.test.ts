import { describe, expect, it } from 'vitest'
import { getFormationName, getFormationsForMode } from './formationsForMode'

describe('getFormationsForMode', () => {
  it.each([
    ['fm', 52],
    ['normal', 18],
  ] as const)('gives the formations of %s mode, all named', (mode, numOfFormations) => {
    const modeFormations = getFormationsForMode(mode)

    expect(modeFormations).toHaveLength(numOfFormations)
    for (const { name } of modeFormations) {
      expect(name).toBeTruthy()
    }
  })

  it.each([
    ['fm', '3-4-3 narrow'],
    ['normal', '3-4-2-1'],
  ] as const)('gives the id, the name in %s mode and the outfield positions', (mode, name) => {
    expect(getFormationsForMode(mode)).toContainEqual({
      id: '3-4-3-narrow',
      name,
      outfieldPositions: ['WBL', 'DC', 'DC', 'DC', 'WBR', 'DM', 'DM', 'AMC', 'AMC', 'ST'],
    })
  })
})

describe('getFormationName', () => {
  it.each([
    ['fm', '3-4-3 narrow'],
    ['normal', '3-4-2-1'],
  ] as const)('gives the name shown in %s mode', (mode, name) => {
    expect(getFormationName(mode, '3-4-3-narrow')).toBe(name)
  })

  it('throws for a formation the mode does not have', () => {
    expect(() => getFormationName('normal', '4-3-3-2-dm')).toThrow('No formation 4-3-3-2-dm in normal mode')
  })
})
