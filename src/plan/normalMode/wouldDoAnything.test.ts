import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { moveByMetres, type PitchMetres } from '../pitchMeasurements'
import type { TeamId } from '../teamId'
import { deepFreeze } from '../testHelpers'
import type { NormalModeChange } from './normalModeChange'
import type { NormalModePlan } from './normalModePlan'
import { normalModePlanReducer } from './normalModePlanReducer'
import { findPlayer, newPlan, withFormationId } from './testHelpers'
import { wouldDoAnything } from './wouldDoAnything'

const clear = { type: 'clear' } as const
const reset = { type: 'reset' } as const

function run(plan: NormalModePlan, ...changes: NormalModeChange[]): NormalModePlan {
  return changes.reduce(normalModePlanReducer, plan)
}

function choose(teamId: TeamId, formationId: string): NormalModeChange {
  return { type: 'chooseFormation', teamId, formationId }
}

function move(playerId: string, coordinates: PitchCoordinates): NormalModeChange {
  return { type: 'movePlayer', playerId, coordinates }
}

function name(playerId: string): NormalModeChange {
  return { type: 'namePlayer', playerId, typedName: 'Sam' }
}

function coordinatesOf(plan: NormalModePlan, playerId: string): PitchCoordinates {
  return findPlayer(plan, playerId)!.coordinates!
}

function moveBy(plan: NormalModePlan, playerId: string, metres: PitchMetres): NormalModePlan {
  return run(plan, move(playerId, moveByMetres(coordinatesOf(plan, playerId), metres)))
}

const switchAttack: NormalModeChange = { type: 'switchAttackingTeam' }
const opponentOff: NormalModeChange = { type: 'setOpponent', isOpponentOn: false }
const goalkeepersOn: NormalModeChange = { type: 'setGoalkeepers', hasGoalkeepers: true }
const matchup = [choose('myTeam', '4-4-2'), choose('opponent', '4-3-3')]

const inFormation = run(newPlan(), ...matchup)

describe('Reset', () => {
  it.each(getFormationsForMode('normal').map(({ id }) => id))('is off once %s is chosen and everyone stands in it', (formationId) => {
    const plan = run(newPlan(), choose('myTeam', formationId), choose('opponent', formationId))

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(false)
  })

  it.each<[string, NormalModeChange[]]>([
    ['a swap', [...matchup, switchAttack]],
    ['changing ends', [choose('myTeam', '4-4-2'), switchAttack]],
    ['switching goalkeepers on', [...matchup, goalkeepersOn]],
  ])('stays off after %s', (_, changes) => {
    expect(wouldDoAnything(deepFreeze(run(newPlan(), ...changes)), reset)).toBe(false)
  })

  it('is on once a player is moved', () => {
    const plan = run(inFormation, move('my-team-starter-1', { x: 50, y: 50 }))

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(true)
  })

  it('is on once the ball is moved', () => {
    const plan = run(inFormation, { type: 'moveBall', coordinates: { x: 10, y: 10 } })

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(true)
  })

  it('is on while a sub is on the pitch', () => {
    const plan = run(inFormation, { type: 'setNumberOfSubs', numberOfSubs: 9 }, move('my-team-sub-1', { x: 5, y: 50 }))

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(true)
  })

  it('is off when a moved player is put back on their spot', () => {
    const start = coordinatesOf(inFormation, 'my-team-starter-1')
    const plan = run(inFormation, move('my-team-starter-1', { x: 50, y: 50 }), move('my-team-starter-1', start))

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(false)
  })

  it('is off when moving out and back leaves only a rounding error', () => {
    const start = run(newPlan(), choose('myTeam', '3-4-3-narrow'))
    const plan = moveBy(moveBy(start, 'my-team-starter-2', { across: 2, along: 0 }), 'my-team-starter-2', { across: -2, along: 0 })

    expect(coordinatesOf(plan, 'my-team-starter-2')).not.toEqual(coordinatesOf(start, 'my-team-starter-2'))
    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(false)
  })

  it('is off when players were only named, because names stay', () => {
    expect(wouldDoAnything(deepFreeze(run(inFormation, name('my-team-starter-1'))), reset)).toBe(false)
  })

  it('is off when only a switched-off opponent is out of place', () => {
    const plan = run(inFormation, opponentOff)

    expect(normalModePlanReducer(plan, reset)).not.toBe(plan)
    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(false)
  })

  it('is on when my defenders are still where they made room for a switched-off opponent', () => {
    const plan = run(newPlan({ attackingTeam: 'opponent' }), ...matchup, opponentOff)

    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(true)
  })

  it.each<[string, NormalModePlan]>([
    ['no team has a formation', run(newPlan(), move('my-team-starter-1', { x: 50, y: 50 }))],
    ['nobody is on the pitch', run(withFormationId(newPlan(), 'myTeam', '4-4-2'), { type: 'moveBall', coordinates: { x: 10, y: 10 } })],
  ])('is off while %s', (_, plan) => {
    expect(wouldDoAnything(deepFreeze(plan), reset)).toBe(false)
  })
})

describe('Clear', () => {
  it.each([true, false])('is off in a new plan with the opponent on: %s', (isOpponentOn) => {
    expect(wouldDoAnything(deepFreeze(newPlan({ isOpponentOn })), clear)).toBe(false)
  })

  it('is on while players stand in formation, when Reset is off', () => {
    expect(wouldDoAnything(deepFreeze(inFormation), reset)).toBe(false)
    expect(wouldDoAnything(deepFreeze(inFormation), clear)).toBe(true)
  })

  it.each<[string, NormalModePlan]>([
    ['a player on the bench has a name', run(newPlan(), name('my-team-starter-1'))],
    ['an opponent player on the bench has a name', run(newPlan(), name('opponent-starter-1'))],
    ['my team has a formation', withFormationId(newPlan(), 'myTeam', '4-4-2')],
    ['the opponent has a formation', withFormationId(newPlan(), 'opponent', '4-4-2')],
    ['the ball is off the centre spot', run(newPlan(), { type: 'moveBall', coordinates: { x: 10, y: 10 } })],
  ])('is on with an empty pitch when %s', (_, plan) => {
    expect(wouldDoAnything(deepFreeze(plan), clear)).toBe(true)
  })

  it.each<[string, NormalModePlan]>([
    ['a switched-off opponent', run(newPlan(), choose('opponent', '4-4-2'), name('opponent-starter-1'), opponentOff)],
    ['a switched-off sub', run(newPlan(), name('my-team-sub-1'))],
    ['a switched-off goalkeeper', run(newPlan(), name('my-team-goalkeeper'))],
  ])('is off when only %s has something to remove', (_, plan) => {
    expect(normalModePlanReducer(plan, clear)).not.toBe(plan)
    expect(wouldDoAnything(deepFreeze(plan), clear)).toBe(false)
  })
})
