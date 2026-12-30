import { describe, expect, it } from 'vitest'
import { formations } from './data'
import { phaseSchema, type Phase, type PositionId } from './schemas'
import { startingCoordinates } from './startingCoordinates'
import { withGoalkeeper } from './testHelpers'

const phases = phaseSchema.options
const backThree: PositionId[] = ['DC', 'DC', 'DC']
const backFour: PositionId[] = ['DL', 'DC', 'DC', 'DR']
const backFive: PositionId[] = ['WBL', 'DC', 'DC', 'DC', 'WBR']

function yCoordinatesOf(positionsLeftToRight: PositionId[], wanted: PositionId, phase: Phase): number[] {
  return startingCoordinates(positionsLeftToRight, phase)
    .filter((_, playerIndex) => positionsLeftToRight[playerIndex] === wanted)
    .map(({ y }) => y)
}

function uniqueYCoordinatesOf(positionsLeftToRight: PositionId[], wanted: PositionId, phase: Phase): number[] {
  return [...new Set(yCoordinatesOf(positionsLeftToRight, wanted, phase))]
}

function xCoordinatesOf(positionsLeftToRight: PositionId[]): number[] {
  return startingCoordinates(positionsLeftToRight, 'inPossession').map(({ x }) => x)
}

describe('starting coordinates', () => {
  it.each([
    ['GK', 9, 9],
    ['DL', 31, 29],
    ['DR', 31, 29],
    ['WBL', 36, 32],
    ['WBR', 36, 32],
    ['ML', 62, 60],
    ['MC', 56, 54],
    ['MR', 62, 60],
    ['AML', 71, 66],
    ['AMR', 71, 66],
    ['ST', 81, 77],
  ] as const)('put a %s at its y coordinate in each phase', (position, inPossession, outOfPossession) => {
    expect(yCoordinatesOf([position], position, 'inPossession')).toEqual([inPossession])
    expect(yCoordinatesOf([position], position, 'outOfPossession')).toEqual([outOfPossession])
  })

  it.each([
    ['two', backFour, 24],
    ['three', backThree, 22],
    ['three between wing backs', backFive, 22],
  ])('set the y coordinate of %s centre backs', (_, positionsLeftToRight, outOfPossession) => {
    expect(uniqueYCoordinatesOf(positionsLeftToRight, 'DC', 'outOfPossession')).toEqual([outOfPossession])
    expect(uniqueYCoordinatesOf(positionsLeftToRight, 'DC', 'inPossession')).toEqual([27])
  })

  it.each([
    [1, 64],
    [2, 66],
    [3, 66],
  ])('set the y coordinate of %i attacking midfielders', (count, outOfPossession) => {
    const positionsLeftToRight = Array.from({ length: count }, (): PositionId => 'AMC')

    expect(uniqueYCoordinatesOf(positionsLeftToRight, 'AMC', 'outOfPossession')).toEqual([outOfPossession])
    expect(uniqueYCoordinatesOf(positionsLeftToRight, 'AMC', 'inPossession')).toEqual([68])
  })

  it.each([
    ['one in front of a back four', [...backFour, 'DM'], [42]],
    ['two in front of a back four', [...backFour, 'DM', 'DM'], [42, 42]],
    ['one in front of a back two', ['DC', 'DC', 'DM'], [40]],
    ['one in front of a back three', [...backThree, 'DM'], [40]],
    ['one in front of a full back and two centre backs', ['DL', 'DC', 'DC', 'DM'], [40]],
    ['one in front of a back five', [...backFive, 'DM'], [40]],
    ['two in front of a back five', [...backFive, 'DM', 'DM'], [40, 40]],
  ] satisfies [string, PositionId[], number[]][])('set the y coordinate of defensive midfielders, %s', (_, positionsLeftToRight, outOfPossession) => {
    expect(yCoordinatesOf(positionsLeftToRight, 'DM', 'outOfPossession')).toEqual(outOfPossession)
    expect(uniqueYCoordinatesOf(positionsLeftToRight, 'DM', 'inPossession')).toEqual([44])
  })

  it.each(['GK', 'DC', 'DM', 'MC', 'AMC', 'ST'] as const)('centre a lone %s', (position) => {
    expect(xCoordinatesOf([position])).toEqual([50])
  })

  it.each(['DC', 'DM', 'MC', 'AMC', 'ST'] as const)('split two %s from the left', (position) => {
    expect(xCoordinatesOf([position, position])).toEqual([37, 63])
  })

  it.each(['DC', 'DM', 'MC', 'AMC', 'ST'] as const)('spread three %s from the left', (position) => {
    expect(xCoordinatesOf([position, position, position])).toEqual([31, 50, 70])
  })

  it.each([
    ['DL', 'DR'],
    ['WBL', 'WBR'],
    ['ML', 'MR'],
    ['AML', 'AMR'],
  ] as const)('put %s and %s wide', (left, right) => {
    expect(xCoordinatesOf([left, right])).toEqual([17, 83])
  })

  it('refuse more players in one position than have x coordinates', () => {
    expect(() => startingCoordinates(['MC', 'MC', 'MC', 'MC'], 'inPossession')).toThrow(RangeError)
  })

  it.each(phases)('never share coordinates in any formation %s', (phase) => {
    for (const { outfieldPositions } of formations) {
      const coordinates = startingCoordinates(withGoalkeeper(outfieldPositions), phase)
      const distinct = new Set(coordinates.map(({ x, y }) => `${x},${y}`))

      expect(coordinates).toHaveLength(11)
      expect(distinct.size).toBe(11)
    }
  })
})
