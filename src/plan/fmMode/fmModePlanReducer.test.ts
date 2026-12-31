import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testHelpers'
import type { FmModeChange } from './fmModeChange'
import { fmModePlanReducer } from './fmModePlanReducer'
import { newPlan } from './testHelpers'

const before = deepFreeze(fmModePlanReducer(deepFreeze(newPlan()), { type: 'namePlayer', playerId: 'my-team-starter-10', typedName: 'Alex' }))

const changesWithAnEffect: Record<FmModeChange['type'], FmModeChange> = {
  chooseFormation: { type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' },
  setMyTeamPhase: { type: 'setMyTeamPhase', myTeamPhase: 'outOfPossession' },
  movePlayer: { type: 'movePlayer', playerId: 'my-team-starter-10', position: { position: 'DM', indexFromLeft: 1 } },
  chooseRole: { type: 'chooseRole', playerId: 'my-team-starter-2', roleId: 'in-possession-advanced-centre-back' },
  namePlayer: { type: 'namePlayer', playerId: 'my-team-starter-1', typedName: 'Sam' },
  setOpponent: { type: 'setOpponent', isOpponentOn: true },
  reset: { type: 'reset' },
}

describe('making a change', () => {
  it.each(Object.values(changesWithAnEffect))('returns the same plan when $type is repeated', (change) => {
    const once = deepFreeze(fmModePlanReducer(before, change))

    expect(once).not.toBe(before)
    expect(fmModePlanReducer(once, change)).toBe(once)
  })

  it('refuses an unknown change', () => {
    const change: FmModeChange = JSON.parse('{ "type": "undo" }')

    expect(() => fmModePlanReducer(before, change)).toThrow(RangeError)
  })
})
