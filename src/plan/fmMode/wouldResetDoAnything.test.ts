import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import { deepFreeze } from '../testHelpers'
import type { FmModeChange } from './fmModeChange'
import type { FmModePlan } from './fmModePlan'
import { fmModePlanReducer } from './fmModePlanReducer'
import { newPlan } from './testHelpers'
import { wouldResetDoAnything } from './wouldResetDoAnything'

const formationIds = getFormationsForMode('fm').map(({ id }) => id)

function run(plan: FmModePlan, ...changes: FmModeChange[]): FmModePlan {
  return changes.reduce(fmModePlanReducer, plan)
}

function choose(formationId: string): FmModeChange {
  return { type: 'chooseFormation', teamId: 'myTeam', formationId }
}

function name(playerId: string): FmModeChange {
  return { type: 'namePlayer', playerId, typedName: 'Sam' }
}

const defend: FmModeChange = { type: 'setMyTeamPhase', myTeamPhase: 'outOfPossession' }
const opponentOn: FmModeChange = { type: 'setOpponent', isOpponentOn: true }
const opponentOff: FmModeChange = { type: 'setOpponent', isOpponentOn: false }
const nameOpponent: FmModeChange = name('opponent-starter-1')

function isReshuffledByReset(plan: FmModePlan): boolean {
  return fmModePlanReducer(plan, { type: 'reset' }) !== plan
}

describe('Reset in FM mode', () => {
  it('is off in a new plan', () => {
    expect(wouldResetDoAnything(deepFreeze(newPlan()))).toBe(false)
  })

  it.each(formationIds)('is off once %s is chosen', (formationId) => {
    expect(wouldResetDoAnything(deepFreeze(run(newPlan(), choose(formationId))))).toBe(false)
  })

  it('is off after any two formations in a row', () => {
    const pairs = formationIds.flatMap((first) => formationIds.map((second) => [first, second] as const))

    expect(pairs.filter(([first, second]) => wouldResetDoAnything(run(newPlan(), choose(first), choose(second))))).toEqual([])
  })

  it('is off when identical players would only trade places', () => {
    const plan = run(newPlan(), choose('4-4-2'))

    expect(isReshuffledByReset(plan)).toBe(true)
    expect(wouldResetDoAnything(deepFreeze(plan))).toBe(false)
  })

  it('is off after two unnamed players swap', () => {
    const plan = run(newPlan(), { type: 'movePlayer', playerId: 'my-team-starter-1', position: { position: 'DR', indexFromLeft: 0 } })

    expect(isReshuffledByReset(plan)).toBe(true)
    expect(wouldResetDoAnything(deepFreeze(plan))).toBe(false)
  })

  it('is off when only attacking or defending has changed', () => {
    expect(wouldResetDoAnything(deepFreeze(run(newPlan(), defend)))).toBe(false)
  })

  it.each<[string, FmModeChange[]]>([
    [
      'a player is moved to a position the formation does not have',
      [{ type: 'movePlayer', playerId: 'my-team-starter-6', position: { position: 'AMC', indexFromLeft: 0 } }],
    ],
    ['a player is named', [name('my-team-starter-1')]],
    ['a role is chosen', [{ type: 'chooseRole', playerId: 'my-team-starter-1', roleId: 'in-possession-inside-full-back' }]],
    [
      'a role is chosen for the phase not on screen',
      [
        defend,
        { type: 'chooseRole', playerId: 'my-team-starter-1', roleId: 'out-of-possession-pressing-full-back' },
        { type: 'setMyTeamPhase', myTeamPhase: 'inPossession' },
      ],
    ],
    ['a switched-on opponent has a named player', [opponentOn, nameOpponent]],
  ])('is on once %s', (_, changes) => {
    expect(wouldResetDoAnything(deepFreeze(run(newPlan(), ...changes)))).toBe(true)
  })

  it('is off when only a switched-off opponent has been changed', () => {
    const plan = run(newPlan(), opponentOn, nameOpponent, opponentOff)

    expect(isReshuffledByReset(plan)).toBe(true)
    expect(wouldResetDoAnything(deepFreeze(plan))).toBe(false)
  })
})
