import { afterEach, describe, expect, it, vi } from 'vitest'
import { formations } from './data'
import { getFormationPositions, type PlayerPosition } from './playerPositions'
import { getAllowedRoles, getPlayerRole } from './playerRole'
import { phaseSchema, type Phase, type PositionId } from './schemas'

const phases = phaseSchema.options

function teamOf(positionsLeftToRight: PositionId[]): PlayerPosition[] {
  return positionsLeftToRight.map((position, playerIndex) => ({
    position,
    indexFromLeft: positionsLeftToRight.slice(0, playerIndex).filter((earlier) => earlier === position).length,
  }))
}

function allowedNamesFor(positionsLeftToRight: PositionId[], phase: Phase): string[][] {
  const team = teamOf(positionsLeftToRight)
  return team.map((player) => getAllowedRoles(team, player, phase).map((role) => role.name))
}

function defaultRoleIdsFor(positionsLeftToRight: PositionId[], phase: Phase): string[] {
  const team = teamOf(positionsLeftToRight)
  return team.map((player) => getPlayerRole(team, player, phase).id)
}

describe('allowed roles', () => {
  it('are only those of the player’s position', () => {
    expect(allowedNamesFor(['GK'], 'inPossession')).toEqual([['Goalkeeper', 'Ball-Playing Goalkeeper', 'No-Nonsense Goalkeeper']])
    expect(allowedNamesFor(['DM'], 'outOfPossession')[0]).toContain('Pressing Defensive Midfielder')
    expect(allowedNamesFor(['MC'], 'outOfPossession')[0]).not.toContain('Pressing Defensive Midfielder')
  })

  const wideCentreBackRoles = {
    inPossession: ['Wide Centre-Back', 'Overlapping Centre-Back'],
    outOfPossession: ['Wide Centre-Back', 'Covering Wide Centre-Back', 'Stopping Wide Centre-Back'],
  }

  function centreBacksOfferedWideRoles(positionsLeftToRight: PositionId[], phase: Phase): boolean[] {
    return allowedNamesFor(positionsLeftToRight, phase)
      .filter((_, playerIndex) => positionsLeftToRight[playerIndex] === 'DC')
      .map((names) => wideCentreBackRoles[phase].every((role) => names.includes(role)))
  }

  describe.each(phases)('for wide and overlapping centre backs %s', (phase) => {
    it.each([
      ['a back two', ['DC', 'DC'], [false, false]],
      ['a back four', ['DL', 'DC', 'DC', 'DR'], [false, false]],
      ['a back three', ['DC', 'DC', 'DC'], [true, false, true]],
      ['a back five', ['WBL', 'DC', 'DC', 'DC', 'WBR'], [true, false, true]],
    ] satisfies [string, PositionId[], boolean[]][])('in %s', (_, positionsLeftToRight, expected) => {
      expect(centreBacksOfferedWideRoles(positionsLeftToRight, phase)).toEqual(expected)
    })

    it('leave the middle centre back without any of them', () => {
      const middleNames = allowedNamesFor(['DC', 'DC', 'DC'], phase)[1]

      for (const role of wideCentreBackRoles[phase]) {
        expect(middleNames).not.toContain(role)
      }
    })
  })

  it('refuse a player who is not in the team', () => {
    expect(() => getAllowedRoles(teamOf(['GK']), { position: 'GK', indexFromLeft: 1 }, 'inPossession')).toThrow(RangeError)
  })
})

describe('default roles', () => {
  it.each([
    ['GK', 'in-possession-goalkeeper', 'out-of-possession-goalkeeper'],
    ['DL', 'in-possession-full-back', 'out-of-possession-full-back'],
    ['DC', 'in-possession-centre-back', 'out-of-possession-centre-back'],
    ['DR', 'in-possession-full-back', 'out-of-possession-full-back'],
    ['WBL', 'in-possession-wing-back', 'out-of-possession-wing-back'],
    ['WBR', 'in-possession-wing-back', 'out-of-possession-wing-back'],
    ['DM', 'in-possession-defensive-midfielder', 'out-of-possession-defensive-midfielder'],
    ['ML', 'in-possession-winger', 'out-of-possession-wide-midfielder'],
    ['MC', 'in-possession-central-midfielder', 'out-of-possession-central-midfielder'],
    ['MR', 'in-possession-winger', 'out-of-possession-wide-midfielder'],
    ['AML', 'in-possession-winger', 'out-of-possession-winger'],
    ['AMC', 'in-possession-attacking-midfielder', 'out-of-possession-attacking-midfielder'],
    ['AMR', 'in-possession-winger', 'out-of-possession-winger'],
    ['ST', 'in-possession-centre-forward', 'out-of-possession-centre-forward'],
  ] as const)('start a lone %s on the right roles', (position, inPossession, outOfPossession) => {
    expect(defaultRoleIdsFor([position], 'inPossession')).toEqual([inPossession])
    expect(defaultRoleIdsFor([position], 'outOfPossession')).toEqual([outOfPossession])
  })

  it.each([
    ['DM', ['in-possession-deep-lying-playmaker', 'in-possession-defensive-midfielder']],
    ['DM', ['in-possession-deep-lying-playmaker', 'in-possession-defensive-midfielder', 'in-possession-defensive-midfielder']],
    ['MC', ['in-possession-attacking-midfielder', 'in-possession-central-midfielder']],
    ['MC', ['in-possession-attacking-midfielder', 'in-possession-central-midfielder', 'in-possession-central-midfielder']],
    ['ST', ['in-possession-centre-forward', 'in-possession-deep-lying-forward']],
    ['ST', ['in-possession-centre-forward', 'in-possession-centre-forward', 'in-possession-deep-lying-forward']],
  ] as const)('change one of the players sharing %s in possession', (position, expected) => {
    const positionsLeftToRight = expected.map(() => position)

    expect(defaultRoleIdsFor(positionsLeftToRight, 'inPossession')).toEqual(expected)
  })

  it('count only the players who share the position', () => {
    expect(defaultRoleIdsFor(['ST', 'MC', 'DC', 'MC', 'ST'], 'inPossession')).toEqual([
      'in-possession-centre-forward',
      'in-possession-attacking-midfielder',
      'in-possession-centre-back',
      'in-possession-central-midfielder',
      'in-possession-deep-lying-forward',
    ])
  })

  it.each([
    ['DM', 'out-of-possession-defensive-midfielder'],
    ['MC', 'out-of-possession-central-midfielder'],
    ['ST', 'out-of-possession-centre-forward'],
  ] as const)('change nothing for players sharing %s out of possession', (position, role) => {
    expect(defaultRoleIdsFor([position, position], 'outOfPossession')).toEqual([role, role])
    expect(defaultRoleIdsFor([position, position, position], 'outOfPossession')).toEqual([role, role, role])
  })

  it.each(phases)('are allowed in their position in every formation %s', (phase) => {
    for (const { id } of formations) {
      const team = getFormationPositions(id, { hasGoalkeeper: true })
      for (const player of team) {
        expect(getAllowedRoles(team, player, phase)).toContain(getPlayerRole(team, player, phase))
      }
    }
  })
})

describe('a player’s role', () => {
  const striker: PlayerPosition = { position: 'ST', indexFromLeft: 0 }
  const defaultStrikerRole = { id: 'in-possession-centre-forward', name: 'Centre Forward' }

  it('is the default when none is chosen', () => {
    expect(getPlayerRole([striker], striker, 'inPossession')).toMatchObject(defaultStrikerRole)
  })

  it('is the chosen one when it is allowed', () => {
    expect(getPlayerRole([striker], striker, 'inPossession', 'in-possession-poacher')).toMatchObject({ name: 'Poacher' })
  })

  it.each([
    ['another position', 'in-possession-winger'],
    ['the other phase', 'out-of-possession-centre-forward'],
  ])('is the default when the chosen one belongs to %s', (_, chosenRoleId) => {
    expect(getPlayerRole([striker], striker, 'inPossession', chosenRoleId)).toMatchObject(defaultStrikerRole)
  })

  it('drops a wide centre back role when a back three becomes a back two', () => {
    const leftCentreBack: PlayerPosition = { position: 'DC', indexFromLeft: 0 }
    const chosenRoleId = 'in-possession-wide-centre-back'

    expect(getPlayerRole(teamOf(['DC', 'DC', 'DC']), leftCentreBack, 'inPossession', chosenRoleId).id).toBe(chosenRoleId)
    expect(getPlayerRole(teamOf(['DC', 'DC']), leftCentreBack, 'inPossession', chosenRoleId).id).toBe('in-possession-centre-back')
  })
})

describe('a default role missing from the data', () => {
  afterEach(() => {
    vi.doUnmock('./data')
    vi.resetModules()
  })

  it('is refused by name', async () => {
    vi.resetModules()
    vi.doMock('./data', async () => ({ ...(await vi.importActual<typeof import('./data')>('./data')), roles: [] }))
    const reloaded = await import('./playerRole')
    const goalkeeper: PlayerPosition = { position: 'GK', indexFromLeft: 0 }

    expect(() => reloaded.getPlayerRole([goalkeeper], goalkeeper, 'inPossession')).toThrow('No role with the id in-possession-goalkeeper')
  })
})
