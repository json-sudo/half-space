import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testHelpers'
import type { NormalModeChange } from './normalModeChange'
import type { NormalModePlan } from './normalModePlan'
import { normalModePlanReducer } from './normalModePlanReducer'
import { newPlan } from './testHelpers'

function applyChanges(changes: readonly NormalModeChange[]): NormalModePlan {
  return deepFreeze(changes.reduce(normalModePlanReducer, deepFreeze(newPlan())))
}

const before = applyChanges([
  { type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' },
  { type: 'movePlayer', playerId: 'my-team-starter-10', coordinates: { x: 90, y: 90 } },
  { type: 'movePlayer', playerId: 'opponent-starter-1', coordinates: { x: 5, y: 95 } },
])

const changesWithAnEffect: Record<Exclude<NormalModeChange['type'], 'switchAttackingTeam'>, NormalModeChange> = {
  movePlayer: { type: 'movePlayer', playerId: 'my-team-starter-1', coordinates: { x: 20, y: 30 } },
  takePlayerOff: { type: 'takePlayerOff', playerId: 'my-team-starter-1' },
  moveBall: { type: 'moveBall', coordinates: { x: 10, y: 10 } },
  namePlayer: { type: 'namePlayer', playerId: 'my-team-starter-1', typedName: 'Sam' },
  chooseFormation: { type: 'chooseFormation', teamId: 'myTeam', formationId: '4-3-3' },
  setGoalkeepers: { type: 'setGoalkeepers', hasGoalkeepers: true },
  setNumberOfSubs: { type: 'setNumberOfSubs', numberOfSubs: 9 },
  setSubGoalkeeper: { type: 'setSubGoalkeeper', hasSubGoalkeeper: true },
  setOpponent: { type: 'setOpponent', isOpponentOn: false },
  clear: { type: 'clear' },
  reset: { type: 'reset' },
}

describe('making a change', () => {
  it.each(Object.values(changesWithAnEffect))('returns the same plan when $type is repeated', (change) => {
    const once = deepFreeze(normalModePlanReducer(before, change))

    expect(once).not.toBe(before)
    expect(normalModePlanReducer(once, change)).toBe(once)
  })

  it('returns the same plan when the attacking team cannot be switched', () => {
    expect(normalModePlanReducer(before, { type: 'switchAttackingTeam' })).toBe(before)
  })

  it('refuses an unknown change', () => {
    const change: NormalModeChange = JSON.parse('{ "type": "rotatePitch" }')

    expect(() => normalModePlanReducer(before, change)).toThrow(RangeError)
  })

  it('switches the attacking team when it can', () => {
    const plan = applyChanges([{ type: 'switchAttackingTeam' }])

    expect(plan.attackingTeam).toBe('opponent')
  })
})
