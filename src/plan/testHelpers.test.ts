import { describe, expect, it } from 'vitest'
import { deepFreeze } from './testHelpers'

describe('deepFreeze', () => {
  it('freezes every object and list, however deep', () => {
    const plan = deepFreeze({ team: { players: [{ coordinates: { x: 50, y: 50 } }] } })

    expect(Object.isFrozen(plan)).toBe(true)
    expect(Object.isFrozen(plan.team.players)).toBe(true)
    expect(Object.isFrozen(plan.team.players[0]?.coordinates)).toBe(true)
  })

  it('gives back the same value', () => {
    const plan = { ball: null, name: 'Sam', numberOfSubs: 9 }

    expect(deepFreeze(plan)).toBe(plan)
  })
})
