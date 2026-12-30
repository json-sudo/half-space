import { describe, expect, it } from 'vitest'
import { formations } from './data'
import { defaultRole } from './defaultRole'
import { allowedRoles } from './allowedRoles'
import { phaseSchema, type Phase, type PositionId } from './schemas'
import { withGoalkeeper } from './testHelpers'

const phases = phaseSchema.options

function defaultsFor(positionsLeftToRight: PositionId[], phase: Phase): string[] {
  return positionsLeftToRight.map((_, playerIndex) => defaultRole(positionsLeftToRight, playerIndex, phase))
}

describe('default roles', () => {
  it.each([
    ['GK', 'Goalkeeper', 'Goalkeeper'],
    ['DL', 'Full-Back', 'Full-Back'],
    ['DC', 'Centre-Back', 'Centre-Back'],
    ['DR', 'Full-Back', 'Full-Back'],
    ['WBL', 'Wing-Back', 'Wing-Back'],
    ['WBR', 'Wing-Back', 'Wing-Back'],
    ['DM', 'Defensive Midfielder', 'Defensive Midfielder'],
    ['ML', 'Winger', 'Wide Midfielder'],
    ['MC', 'Central Midfielder', 'Central Midfielder'],
    ['MR', 'Winger', 'Wide Midfielder'],
    ['AML', 'Winger', 'Winger'],
    ['AMC', 'Attacking Midfielder', 'Attacking Midfielder'],
    ['AMR', 'Winger', 'Winger'],
    ['ST', 'Centre Forward', 'Centre Forward'],
  ] as const)('start a lone %s on the right roles', (position, inPossession, outOfPossession) => {
    expect(defaultRole([position], 0, 'inPossession')).toBe(inPossession)
    expect(defaultRole([position], 0, 'outOfPossession')).toBe(outOfPossession)
  })

  it.each([
    ['DM', ['Deep-Lying Playmaker', 'Defensive Midfielder']],
    ['DM', ['Deep-Lying Playmaker', 'Defensive Midfielder', 'Defensive Midfielder']],
    ['MC', ['Attacking Midfielder', 'Central Midfielder']],
    ['MC', ['Attacking Midfielder', 'Central Midfielder', 'Central Midfielder']],
    ['ST', ['Centre Forward', 'Deep-Lying Forward']],
    ['ST', ['Centre Forward', 'Centre Forward', 'Deep-Lying Forward']],
  ] as const)('change one of the players sharing %s in possession', (position, expected) => {
    const positionsLeftToRight = expected.map(() => position)

    expect(defaultsFor(positionsLeftToRight, 'inPossession')).toEqual(expected)
  })

  it('count only the players who share the position', () => {
    expect(defaultsFor(['ST', 'MC', 'DC', 'MC', 'ST'], 'inPossession')).toEqual([
      'Centre Forward',
      'Attacking Midfielder',
      'Centre-Back',
      'Central Midfielder',
      'Deep-Lying Forward',
    ])
  })

  it.each([
    ['DM', 'Defensive Midfielder'],
    ['MC', 'Central Midfielder'],
    ['ST', 'Centre Forward'],
  ] as const)('change nothing for players sharing %s out of possession', (position, role) => {
    expect(defaultsFor([position, position], 'outOfPossession')).toEqual([role, role])
    expect(defaultsFor([position, position, position], 'outOfPossession')).toEqual([role, role, role])
  })

  it.each(phases)('are allowed in their position in every formation %s', (phase) => {
    for (const { outfieldPositions } of formations) {
      const positionsLeftToRight = withGoalkeeper(outfieldPositions)
      positionsLeftToRight.forEach((_, playerIndex) => {
        const allowed = allowedRoles(positionsLeftToRight, playerIndex, phase).map((role) => role.name)
        expect(allowed).toContain(defaultRole(positionsLeftToRight, playerIndex, phase))
      })
    }
  })
})
