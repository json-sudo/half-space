import { describe, expect, it } from 'vitest'
import { defaultRoles, formations, positions, roles } from './data'
import { allowedRoles } from './allowedRoles'
import { phaseSchema, type Phase, type PositionId } from './schemas'
import { withGoalkeeper } from './testHelpers'

const phases = phaseSchema.options
const idPrefixes: Record<Phase, string> = { inPossession: 'in-possession', outOfPossession: 'out-of-possession' }
const defaultRoleIds: Record<Phase, string[]> = {
  inPossession: [...Object.values(defaultRoles.inPossession), ...Object.values(defaultRoles.inPossessionWhenShared).map(({ role }) => role)],
  outOfPossession: Object.values(defaultRoles.outOfPossession),
}

function namesFor(positionsLeftToRight: PositionId[], playerIndex: number, phase: Phase): string[] {
  return allowedRoles(positionsLeftToRight, playerIndex, phase).map((role) => role.name)
}

describe('roles', () => {
  it.each([
    ['inPossession', 40],
    ['outOfPossession', 39],
  ] as const)('has %s roles with unique names', (phase, count) => {
    const names = roles.filter((role) => role.phase === phase).map((role) => role.name)

    expect(names).toHaveLength(count)
    expect(new Set(names).size).toBe(count)
  })

  it('gives every role a unique id made from its phase and name', () => {
    expect(new Set(roles.map((role) => role.id)).size).toBe(79)
    for (const { id, phase, name } of roles) {
      expect(id).toBe(`${idPrefixes[phase]}-${name.toLowerCase().replaceAll(' ', '-')}`)
    }
  })

  it.each(phases)('has a role in the right phase for every default role id %s', (phase) => {
    const idsInPhase = roles.filter((role) => role.phase === phase).map((role) => role.id)

    expect(idsInPhase).toEqual(expect.arrayContaining(defaultRoleIds[phase]))
  })

  it.each(phases)('gives every formation position a y coordinate and a role %s', (phase) => {
    for (const { outfieldPositions } of formations) {
      const positionsLeftToRight = withGoalkeeper(outfieldPositions)
      positionsLeftToRight.forEach((position, playerIndex) => {
        expect(positions[position].yCoordinates[phase]).toBeGreaterThan(0)
        expect(allowedRoles(positionsLeftToRight, playerIndex, phase).length).toBeGreaterThan(0)
      })
    }
  })

  it('offers only the roles of the player’s position', () => {
    expect(namesFor(['GK'], 0, 'inPossession')).toEqual(['Goalkeeper', 'Ball-Playing Goalkeeper', 'No-Nonsense Goalkeeper'])
    expect(namesFor(['DM'], 0, 'outOfPossession')).toContain('Pressing Defensive Midfielder')
    expect(namesFor(['MC'], 0, 'outOfPossession')).not.toContain('Pressing Defensive Midfielder')
  })

  const wideCentreBackRoles = {
    inPossession: ['Wide Centre-Back', 'Overlapping Centre-Back'],
    outOfPossession: ['Wide Centre-Back', 'Covering Wide Centre-Back', 'Stopping Wide Centre-Back'],
  }

  function centreBacksOfferedWideRoles(positionsLeftToRight: PositionId[], phase: Phase): boolean[] {
    return positionsLeftToRight.flatMap((position, playerIndex) => {
      if (position !== 'DC') return []
      const names = namesFor(positionsLeftToRight, playerIndex, phase)
      return [wideCentreBackRoles[phase].every((role) => names.includes(role))]
    })
  }

  describe.each(phases)('wide and overlapping centre back roles %s', (phase) => {
    it.each([
      ['a back two', ['DC', 'DC'], [false, false]],
      ['a back four', ['DL', 'DC', 'DC', 'DR'], [false, false]],
      ['a back three', ['DC', 'DC', 'DC'], [true, false, true]],
      ['a back five', ['WBL', 'DC', 'DC', 'DC', 'WBR'], [true, false, true]],
    ] satisfies [string, PositionId[], boolean[]][])('in %s', (_, positionsLeftToRight, expected) => {
      expect(centreBacksOfferedWideRoles(positionsLeftToRight, phase)).toEqual(expected)
    })

    it('are not offered to the middle centre back', () => {
      const names = namesFor(['DC', 'DC', 'DC'], 1, phase)

      for (const role of wideCentreBackRoles[phase]) {
        expect(names).not.toContain(role)
      }
    })
  })

  it('refuses a player who is not in the team', () => {
    expect(() => allowedRoles(['GK'], 1, 'inPossession')).toThrow(RangeError)
  })
})
