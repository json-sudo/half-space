import { describe, expect, it } from 'vitest'
import { formations } from './data'
import { compareFromDefenceUp, countPlayersSharingPosition, getFormationPositions, isPositionFull, type PlayerPosition } from './playerPositions'

const centralMidfielders: PlayerPosition[] = [
  { position: 'MC', indexFromLeft: 0 },
  { position: 'MC', indexFromLeft: 1 },
  { position: 'MC', indexFromLeft: 2 },
]

const outfield433: PlayerPosition[] = [
  { position: 'DL', indexFromLeft: 0 },
  { position: 'DC', indexFromLeft: 0 },
  { position: 'DC', indexFromLeft: 1 },
  { position: 'DR', indexFromLeft: 0 },
  { position: 'DM', indexFromLeft: 0 },
  { position: 'MC', indexFromLeft: 0 },
  { position: 'MC', indexFromLeft: 1 },
  { position: 'AML', indexFromLeft: 0 },
  { position: 'AMR', indexFromLeft: 0 },
  { position: 'ST', indexFromLeft: 0 },
]

describe('formation positions', () => {
  it('numbers players sharing a position from the left', () => {
    expect(getFormationPositions('4-3-3', { hasGoalkeeper: false })).toEqual(outfield433)
  })

  it('adds the goalkeeper only when asked', () => {
    expect(getFormationPositions('4-3-3', { hasGoalkeeper: true })).toEqual([{ position: 'GK', indexFromLeft: 0 }, ...outfield433])
  })

  it('gives 10 players, or 11 with a goalkeeper, in every formation', () => {
    for (const { id } of formations) {
      expect(getFormationPositions(id, { hasGoalkeeper: false })).toHaveLength(10)
      expect(getFormationPositions(id, { hasGoalkeeper: true })).toHaveLength(11)
    }
  })

  it('refuses an unknown formation', () => {
    expect(() => getFormationPositions('4-4-3', { hasGoalkeeper: true })).toThrow(RangeError)
  })
})

describe('a full position', () => {
  it('holds one full back', () => {
    expect(isPositionFull([], 'DL')).toBe(false)
    expect(isPositionFull([{ position: 'DL', indexFromLeft: 0 }], 'DL')).toBe(true)
  })

  it.each([
    [1, false],
    [2, false],
    [3, true],
  ])('is judged for %i central midfielders', (count, isFull) => {
    expect(isPositionFull(centralMidfielders.slice(0, count), 'MC')).toBe(isFull)
  })
})

describe('players sharing a position', () => {
  it('counts only those in the player’s position', () => {
    expect(countPlayersSharingPosition(outfield433, { position: 'MC', indexFromLeft: 1 })).toBe(2)
    expect(countPlayersSharingPosition(outfield433, { position: 'ST', indexFromLeft: 0 })).toBe(1)
  })

  it.each([
    ['a position nobody has', { position: 'AMC', indexFromLeft: 0 }],
    ['a position further right than anyone', { position: 'MC', indexFromLeft: 2 }],
  ] satisfies [string, PlayerPosition][])('refuses %s', (_, player) => {
    expect(() => countPlayersSharingPosition(outfield433, player)).toThrow(RangeError)
  })
})

describe('the order from the defence up, left to right', () => {
  it.each(formations.map(({ id }) => id))('is the order %s already lists its positions in', (id) => {
    const listed = getFormationPositions(id, { hasGoalkeeper: true })

    expect(listed.toReversed().toSorted(compareFromDefenceUp)).toEqual(listed)
  })

  it.each([
    ['DL', 'WBL'],
    ['DR', 'WBR'],
  ] as const)('puts %s before %s, which no formation has together', (fullBack, wingBack) => {
    const inOrder: PlayerPosition[] = [
      { position: fullBack, indexFromLeft: 0 },
      { position: wingBack, indexFromLeft: 0 },
    ]

    expect(inOrder.toReversed().toSorted(compareFromDefenceUp)).toEqual(inOrder)
  })
})
