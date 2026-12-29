import { describe, expect, it } from 'vitest'
import { positions } from './data'
import type { Phase, PositionId } from './schemas'

const everyPosition: PositionId[] = [
  'GK',
  'DL',
  'DC',
  'DR',
  'WBL',
  'WBR',
  'DM',
  'ML',
  'MC',
  'MR',
  'AML',
  'AMC',
  'AMR',
  'ST',
]

const phases: Phase[] = ['inPossession', 'outOfPossession']

describe('positions', () => {
  it('holds the 14 FM positions', () => {
    expect(Object.keys(positions)).toEqual(everyPosition)
  })

  it('labels each position as the glossary does in both modes', () => {
    const labels = everyPosition.map((id) => [positions[id].labels.fm, positions[id].labels.normal])

    expect(labels).toEqual([
      ['GK', 'GK'],
      ['DL', 'FB'],
      ['DC', 'CB'],
      ['DR', 'FB'],
      ['WBL', 'WB'],
      ['WBR', 'WB'],
      ['DM', 'DM'],
      ['ML', 'LM'],
      ['MC', 'CM'],
      ['MR', 'RM'],
      ['AML', 'LW'],
      ['AMC', 'CAM'],
      ['AMR', 'RW'],
      ['ST', 'ST'],
    ])
  })

  it.each([
    ['defence', ['GK', 'DL', 'DC', 'DR', 'WBL', 'WBR']],
    ['midfield', ['DM', 'ML', 'MC', 'MR']],
    ['attack', ['AML', 'AMC', 'AMR', 'ST']],
  ])('puts the right positions in %s', (line, ids) => {
    expect(everyPosition.filter((id) => positions[id].line === line)).toEqual(ids)
  })

  it.each(phases)('raises heights from goalkeeper to defensive midfielder %s', (phase) => {
    const backToFront = (['GK', 'DC', 'DL', 'WBL', 'DM'] as const).map((id) => {
      const { heights } = positions[id]
      const usual = heights[phase]
      const other = phase === 'outOfPossession' ? heights.outOfPossessionException : undefined
      return { lowest: Math.min(usual, other ?? usual), highest: Math.max(usual, other ?? usual) }
    })

    backToFront.slice(1).forEach((further, index) => {
      expect(further.lowest).toBeGreaterThan(backToFront[index]!.highest)
    })
  })
})
