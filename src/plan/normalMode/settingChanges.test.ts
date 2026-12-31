import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testHelpers'
import type { NormalModePlan } from './normalModePlan'
import { getPlayersOnPitch } from './normalModePlanQueries'
import { setGoalkeepers, setNumberOfSubs, setOpponent, setSubGoalkeeper } from './settingChanges'
import { findPlayer, newPlan, withFormationId, withPlayerAt } from './testHelpers'

function planWithGoalkeeperAt(coordinates: { x: number; y: number }, settings: Partial<NormalModePlan> = {}): NormalModePlan {
  const plan = newPlan({ hasGoalkeepers: true, ...settings })
  const goalkeeper = { ...plan.myTeam.goalkeeper, name: 'Sam', coordinates, isMovedByUser: true }

  return deepFreeze({ ...plan, myTeam: { ...plan.myTeam, goalkeeper } })
}

describe('switching goalkeepers on', () => {
  it('puts the goalkeeper of a team with a formation in goal', () => {
    const plan = setGoalkeepers(deepFreeze(withFormationId(newPlan(), 'myTeam', '4-4-2')), { hasGoalkeepers: true })

    expect(plan.hasGoalkeepers).toBe(true)
    expect(plan.myTeam.goalkeeper).toEqual({
      id: 'my-team-goalkeeper',
      name: null,
      position: { position: 'GK', indexFromLeft: 0 },
      coordinates: { x: 50, y: 9 },
      isMovedByUser: false,
    })
  })

  it('leaves the goalkeeper of a team without a formation on the bench', () => {
    const plan = setGoalkeepers(deepFreeze(withFormationId(newPlan(), 'myTeam', '4-4-2')), { hasGoalkeepers: true })

    expect(plan.opponent.goalkeeper.coordinates).toBeNull()
  })

  it.each([true, false])('does the same for the defending team, with the opponent on set to %s', (isOpponentOn) => {
    const plan = setGoalkeepers(deepFreeze(withFormationId(newPlan({ isOpponentOn }), 'opponent', '4-4-2')), { hasGoalkeepers: true })

    expect(plan.opponent.goalkeeper.coordinates).toEqual({ x: 50, y: 91 })
  })

  it('leaves a moved goalkeeper where they are when goalkeepers are already on', () => {
    const plan = planWithGoalkeeperAt({ x: 20, y: 40 })

    expect(setGoalkeepers(plan, { hasGoalkeepers: true })).toBe(plan)
  })
})

describe('switching goalkeepers off', () => {
  it('sends them to the bench and keeps their names', () => {
    const plan = setGoalkeepers(planWithGoalkeeperAt({ x: 50, y: 9 }), { hasGoalkeepers: false })

    expect(plan.hasGoalkeepers).toBe(false)
    expect(plan.myTeam.goalkeeper).toEqual({ id: 'my-team-goalkeeper', name: 'Sam', position: null, coordinates: null, isMovedByUser: false })
  })
})

function planWithSubsOnPitch(): NormalModePlan {
  const plan = newPlan({ numberOfSubs: 15 })
  const subs = plan.myTeam.subs.map((sub, subIndex) => ({ ...sub, name: `Sub ${subIndex + 1}`, coordinates: { x: subIndex, y: 50 } }))

  return deepFreeze({ ...plan, myTeam: { ...plan.myTeam, subs } })
}

describe('the number of subs', () => {
  it('brings hidden subs back with their names and coordinates when raised again', () => {
    const before = planWithSubsOnPitch()

    const lowered = setNumberOfSubs(before, { numberOfSubs: 9 })
    const raised = setNumberOfSubs(deepFreeze(lowered), { numberOfSubs: 15 })

    expect(getPlayersOnPitch(lowered).myTeam).toHaveLength(9)
    expect(raised).toEqual(before)
  })
})

describe('the sub goalkeeper', () => {
  it('only changes the setting, so S1 keeps their name and coordinates', () => {
    const before = planWithSubsOnPitch()

    expect(setSubGoalkeeper(before, { hasSubGoalkeeper: true })).toEqual({ ...before, hasSubGoalkeeper: true })
  })
})

describe('the opponent', () => {
  it('keeps their formation, names and coordinates while switched off', () => {
    const plan = newPlan()
    const [first, ...others] = plan.opponent.starters
    const starters = [{ ...first!, name: 'Alex', coordinates: { x: 40, y: 60 } }, ...others]
    const before = deepFreeze(withFormationId({ ...plan, opponent: { ...plan.opponent, starters } }, 'opponent', '4-4-2'))

    const off = setOpponent(before, { isOpponentOn: false })
    const on = setOpponent(deepFreeze(off), { isOpponentOn: true })

    expect(off.myTeam).toEqual(before.myTeam)
    expect(findPlayer(off, 'opponent-starter-1')).toMatchObject({ name: 'Alex', coordinates: { x: 40, y: 60 } })
    expect(on).toEqual(before)
  })
})

function planWithHiddenSubOnDefender(): NormalModePlan {
  const withSub = withPlayerAt(newPlan({ numberOfSubs: 9 }), 'my-team-sub-10', { x: 50, y: 50 }, true)

  return deepFreeze(withPlayerAt(withSub, 'opponent-starter-1', { x: 50, y: 50 }, true))
}

describe('making room after a setting puts players on the pitch', () => {
  it('moves an attacker out of the way of a goalkeeper switched on', () => {
    const inOpponentGoal = withPlayerAt(withFormationId(newPlan(), 'opponent', '4-4-2'), 'my-team-starter-1', { x: 50, y: 91 }, true)

    const plan = setGoalkeepers(deepFreeze(inOpponentGoal), { hasGoalkeepers: true })

    expect(findPlayer(plan, 'opponent-goalkeeper')?.coordinates).toEqual({ x: 50, y: 91 })
    expect(findPlayer(plan, 'my-team-starter-1')?.coordinates?.y).toBeLessThan(87)
  })

  it('moves a defender out of the way of a sub who comes back', () => {
    const plan = setNumberOfSubs(planWithHiddenSubOnDefender(), { numberOfSubs: 12 })

    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates?.y).toBeGreaterThan(54)
  })

  it('moves a defender out of the way when the opponent is switched on', () => {
    const off = withPlayerAt(planWithHiddenSubOnDefender(), 'my-team-starter-1', { x: 50, y: 50 }, true)

    const plan = setOpponent(deepFreeze({ ...off, isOpponentOn: false }), { isOpponentOn: true })

    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates?.y).toBeGreaterThan(54)
  })

  it('leaves overlaps the user made when the opponent is already on', () => {
    const before = deepFreeze(withPlayerAt(planWithHiddenSubOnDefender(), 'my-team-starter-1', { x: 50, y: 50 }, true))

    expect(setOpponent(before, { isOpponentOn: true })).toBe(before)
  })
})
