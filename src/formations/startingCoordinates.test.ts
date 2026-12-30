import { describe, expect, it } from 'vitest'
import { formations } from './data'
import { phaseSchema, type Phase, type PositionId } from './schemas'
import { getFormationPositions, type PlayerPosition } from './playerPositions'
import { getStartingCoordinates } from './startingCoordinates'

const phases = phaseSchema.options
const backTwo: PositionId[] = ['DC', 'DC']
const backThree: PositionId[] = ['DC', 'DC', 'DC']
const backFour: PositionId[] = ['DL', 'DC', 'DC', 'DR']
const backFive: PositionId[] = ['WBL', 'DC', 'DC', 'DC', 'WBR']

function teamOf(positionsLeftToRight: PositionId[]): PlayerPosition[] {
  return positionsLeftToRight.map((position, playerIndex) => ({
    position,
    indexFromLeft: positionsLeftToRight.slice(0, playerIndex).filter((earlier) => earlier === position).length,
  }))
}

function coordinatesOf(positionsLeftToRight: PositionId[], phase: Phase) {
  const team = teamOf(positionsLeftToRight)
  return team.map((player) => getStartingCoordinates(team, player, phase))
}

function yCoordinatesOf(positionsLeftToRight: PositionId[], wanted: PositionId, phase: Phase): number[] {
  return coordinatesOf(positionsLeftToRight, phase)
    .filter((_, playerIndex) => positionsLeftToRight[playerIndex] === wanted)
    .map(({ y }) => y)
}

function xCoordinatesOf(positionsLeftToRight: PositionId[]): number[] {
  return coordinatesOf(positionsLeftToRight, 'inPossession').map(({ x }) => x)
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
    ['DC', 27, 24],
    ['DM', 44, 40],
    ['AMC', 68, 66],
  ] as const)('put one, two or three %s at the same y coordinate in each phase', (position, inPossession, outOfPossession) => {
    for (const count of [1, 2, 3]) {
      const positionsLeftToRight = Array.from({ length: count }, (): PositionId => position)

      expect(yCoordinatesOf(positionsLeftToRight, position, 'inPossession')).toEqual(Array(count).fill(inPossession))
      expect(yCoordinatesOf(positionsLeftToRight, position, 'outOfPossession')).toEqual(Array(count).fill(outOfPossession))
    }
  })

  it.each([
    ['two', backTwo],
    ['three', backThree],
    ['four', backFour],
    ['five', backFive],
  ])('keep the y coordinate of a defensive midfielder in front of a back %s', (_, back) => {
    expect(yCoordinatesOf([...back, 'DM'], 'DM', 'outOfPossession')).toEqual([40])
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
    expect(() => coordinatesOf(['MC', 'MC', 'MC', 'MC'], 'inPossession')).toThrow(RangeError)
  })

  it('refuses a player who is not in the team', () => {
    expect(() => getStartingCoordinates(teamOf(['MC']), { position: 'MC', indexFromLeft: 1 }, 'inPossession')).toThrow(RangeError)
  })

  it.each(phases)('never share coordinates in any formation %s', (phase) => {
    for (const { id } of formations) {
      const team = getFormationPositions(id, { hasGoalkeeper: true })
      const coordinates = team.map((player) => getStartingCoordinates(team, player, phase))
      const distinct = new Set(coordinates.map(({ x, y }) => `${x},${y}`))

      expect(distinct.size).toBe(11)
    }
  })

  it.each(phases)('stay the same whatever order the team is listed in %s', (phase) => {
    for (const { id } of formations) {
      const team = getFormationPositions(id, { hasGoalkeeper: true })
      const reordered = team.toReversed()

      for (const player of team) {
        expect(getStartingCoordinates(reordered, player, phase)).toEqual(getStartingCoordinates(team, player, phase))
      }
    }
  })
})
