import { describe, expect, it } from 'vitest'
import { formations, positions, roles } from './data'
import { rolesFor } from './rolesFor'
import type { Phase, PositionId } from './schemas'

const phases: Phase[] = ['inPossession', 'outOfPossession']

function namesFor(teamPositions: PositionId[], playerIndex: number, phase: Phase): string[] {
  return rolesFor(teamPositions, playerIndex, phase).map((role) => role.name)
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

  it.each(phases)('gives every formation position a height and a role %s', (phase) => {
    for (const { positions: outfield } of formations) {
      const team: PositionId[] = ['GK', ...outfield]
      team.forEach((position, playerIndex) => {
        expect(positions[position].heights[phase]).toBeGreaterThan(0)
        expect(rolesFor(team, playerIndex, phase).length).toBeGreaterThan(0)
      })
    }
  })

  it('offers only the roles of the player’s position', () => {
    expect(namesFor(['GK'], 0, 'inPossession')).toEqual([
      'Goalkeeper',
      'Ball-Playing Goalkeeper',
      'No-Nonsense Goalkeeper',
    ])
    expect(namesFor(['DM'], 0, 'outOfPossession')).toContain('Pressing Defensive Midfielder')
    expect(namesFor(['MC'], 0, 'outOfPossession')).not.toContain('Pressing Defensive Midfielder')
  })

  const wideCentreBackRoles = {
    inPossession: ['Wide Centre-Back', 'Overlapping Centre-Back'],
    outOfPossession: ['Wide Centre-Back', 'Covering Wide Centre-Back', 'Stopping Wide Centre-Back'],
  }

  function centreBacksOfferedWideRoles(teamPositions: PositionId[], phase: Phase): boolean[] {
    return teamPositions.flatMap((position, playerIndex) => {
      if (position !== 'DC') return []
      const names = namesFor(teamPositions, playerIndex, phase)
      return [wideCentreBackRoles[phase].every((role) => names.includes(role))]
    })
  }

  describe.each(phases)('wide and overlapping centre back roles %s', (phase) => {
    it.each([
      ['a back two', ['DC', 'DC'], [false, false]],
      ['a back four', ['DL', 'DC', 'DC', 'DR'], [false, false]],
      ['a back three', ['DC', 'DC', 'DC'], [true, false, true]],
      ['a back five', ['WBL', 'DC', 'DC', 'DC', 'WBR'], [true, false, true]],
    ] satisfies [string, PositionId[], boolean[]][])('in %s', (_, teamPositions, expected) => {
      expect(centreBacksOfferedWideRoles(teamPositions, phase)).toEqual(expected)
    })

    it('are not offered to the middle centre back', () => {
      const names = namesFor(['DC', 'DC', 'DC'], 1, phase)

      for (const role of wideCentreBackRoles[phase]) {
        expect(names).not.toContain(role)
      }
    })
  })

  it('refuses a player who is not in the team', () => {
    expect(() => rolesFor(['GK'], 1, 'inPossession')).toThrow(RangeError)
  })
})
