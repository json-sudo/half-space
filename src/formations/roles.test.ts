import { describe, expect, it } from 'vitest'
import { defaultRoles, formations, positions, roles } from './data'
import { getFormationPositions } from './playerPositions'
import { getAllowedRoles } from './playerRole'
import { phaseSchema, type Phase } from './schemas'

const phases = phaseSchema.options
const idPrefixes: Record<Phase, string> = { inPossession: 'in-possession', outOfPossession: 'out-of-possession' }
const defaultRoleIds: Record<Phase, string[]> = {
  inPossession: [...Object.values(defaultRoles.inPossession), ...Object.values(defaultRoles.inPossessionWhenShared).map(({ role }) => role)],
  outOfPossession: Object.values(defaultRoles.outOfPossession),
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
    for (const { id } of formations) {
      const team = getFormationPositions(id, { hasGoalkeeper: true })
      for (const player of team) {
        expect(positions[player.position].yCoordinates[phase]).toBeGreaterThan(0)
        expect(getAllowedRoles(team, player, phase).length).toBeGreaterThan(0)
      }
    }
  })
})
