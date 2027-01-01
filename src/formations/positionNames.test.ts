import { describe, expect, it } from 'vitest'
import type { PlayerPosition } from './playerPositions'
import { getPositionLabel, getSpokenPosition } from './positionNames'
import type { PositionId } from './schemas'

function sharing(position: PositionId, numOfPlayers: number): PlayerPosition[] {
  return Array.from({ length: numOfPlayers }, (_, indexFromLeft) => ({ position, indexFromLeft }))
}

function labelsOf(teamPositions: readonly PlayerPosition[], mode: 'normal' | 'fm'): string[] {
  return teamPositions.map((player) => getPositionLabel(teamPositions, player, mode))
}

function spokenPositionsOf(teamPositions: readonly PlayerPosition[], mode: 'normal' | 'fm'): string[] {
  return teamPositions.map((player) => getSpokenPosition(teamPositions, player, mode))
}

describe.each<[PositionId, string, string, string]>([
  ['GK', 'GK', 'GK', 'goalkeeper'],
  ['DL', 'DL', 'FB', 'left back'],
  ['DC', 'DC', 'CB', 'centre back'],
  ['DR', 'DR', 'FB', 'right back'],
  ['WBL', 'WBL', 'WB', 'left wing back'],
  ['WBR', 'WBR', 'WB', 'right wing back'],
  ['DM', 'DM', 'DM', 'defensive midfielder'],
  ['ML', 'ML', 'LM', 'left midfielder'],
  ['MC', 'MC', 'CM', 'central midfielder'],
  ['MR', 'MR', 'RM', 'right midfielder'],
  ['AML', 'AML', 'LW', 'left winger'],
  ['AMC', 'AMC', 'CAM', 'attacking midfielder'],
  ['AMR', 'AMR', 'RW', 'right winger'],
  ['ST', 'ST', 'ST', 'striker'],
])('a player alone at %s', (position, fmLabel, normalLabel, spokenPosition) => {
  const alone = sharing(position, 1)

  it('is labelled in the style of each mode', () => {
    expect(labelsOf(alone, 'fm')).toEqual([fmLabel])
    expect(labelsOf(alone, 'normal')).toEqual([normalLabel])
  })

  it('is read out the same way in both modes', () => {
    expect(spokenPositionsOf(alone, 'fm')).toEqual([spokenPosition])
    expect(spokenPositionsOf(alone, 'normal')).toEqual([spokenPosition])
  })
})

describe.each<[PositionId, string, string]>([
  ['DC', 'CB', 'centre back'],
  ['DM', 'DM', 'defensive midfielder'],
  ['MC', 'CM', 'central midfielder'],
  ['AMC', 'CAM', 'attacking midfielder'],
  ['ST', 'ST', 'striker'],
])('players sharing %s', (position, normalLabel, spokenPosition) => {
  it('have their side added in FM mode when there are two', () => {
    const two = sharing(position, 2)

    expect(labelsOf(two, 'fm')).toEqual([`${position}L`, `${position}R`])
    expect(spokenPositionsOf(two, 'fm')).toEqual([`left ${spokenPosition}`, `right ${spokenPosition}`])
  })

  it('have no side on the middle one of three in FM mode', () => {
    const three = sharing(position, 3)

    expect(labelsOf(three, 'fm')).toEqual([`${position}L`, position, `${position}R`])
    expect(spokenPositionsOf(three, 'fm')).toEqual([`left ${spokenPosition}`, spokenPosition, `right ${spokenPosition}`])
  })

  it.each([2, 3])('have no side in Normal mode when there are %i', (numOfPlayers) => {
    const shared = sharing(position, numOfPlayers)

    expect(labelsOf(shared, 'normal')).toEqual(shared.map(() => normalLabel))
    expect(spokenPositionsOf(shared, 'normal')).toEqual(shared.map(() => spokenPosition))
  })
})
