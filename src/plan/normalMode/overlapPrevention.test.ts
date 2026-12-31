import { describe, expect, it } from 'vitest'
import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { deepFreeze } from '../testHelpers'
import type { NormalModePlan } from './normalModePlan'
import { preventOverlaps } from './overlapPrevention'
import { findPlayer, newPlan, withPlayerAt } from './testHelpers'

// The minimum distance, 1.25 widths of a player who is 5.6% of the pitch width, as a share of the pitch length
const GAP = (1.25 * 0.056 * 68 * 100) / 105

const ATTACKER = 'my-team-starter-1'
const DEFENDER = 'opponent-starter-1'

type Spots = Record<string, PitchCoordinates>

function planWith(spots: Spots, settings: Partial<NormalModePlan> = {}): NormalModePlan {
  const emptyPlan = newPlan({ hasGoalkeepers: true, numberOfSubs: 15, ...settings })

  return deepFreeze(Object.entries(spots).reduce((plan, [playerId, coordinates]) => withPlayerAt(plan, playerId, coordinates), emptyPlan))
}

function coordinatesOf(plan: NormalModePlan, playerId: string): PitchCoordinates {
  return findPlayer(plan, playerId)?.coordinates ?? { x: Number.NaN, y: Number.NaN }
}

function expectAt(plan: NormalModePlan, playerId: string, { x, y }: PitchCoordinates): void {
  expect(coordinatesOf(plan, playerId).x).toBe(x)
  expect(coordinatesOf(plan, playerId).y).toBeCloseTo(y, 6)
}

describe('a defender who is too close to an attacker', () => {
  it.each([
    ['up, when that is nearest', 51, 50 + GAP],
    ['down, when that is nearest', 49, 50 - GAP],
    ['towards their own goal, when both are as near', 50, 50 + GAP],
  ])('moves straight %s', (_, defenderY, expectedY) => {
    const plan = preventOverlaps(planWith({ [ATTACKER]: { x: 50, y: 50 }, [DEFENDER]: { x: 50, y: defenderY } }), [ATTACKER])

    expectAt(plan, DEFENDER, { x: 50, y: expectedY })
    expectAt(plan, ATTACKER, { x: 50, y: 50 })
  })

  it('moves only as far as needed when the attacker is to one side', () => {
    const plan = preventOverlaps(planWith({ [ATTACKER]: { x: 45, y: 50 }, [DEFENDER]: { x: 50, y: 50 } }), [ATTACKER])

    const across = 5 * 0.68
    const along = (coordinatesOf(plan, DEFENDER).y - 50) * 1.05

    expect(Math.hypot(across, along)).toBeCloseTo(1.25 * 0.056 * 68, 6)
  })

  it('moves even when the user dragged them there', () => {
    const before = deepFreeze(withPlayerAt(planWith({ [ATTACKER]: { x: 50, y: 50 } }), DEFENDER, { x: 50, y: 51 }, true))

    const plan = preventOverlaps(before, [ATTACKER])

    expectAt(plan, DEFENDER, { x: 50, y: 50 + GAP })
    expect(findPlayer(plan, DEFENDER)?.isMovedByUser).toBe(true)
  })

  it('moves clear of every attacker, not only the one they were too close to', () => {
    const plan = preventOverlaps(planWith({ [ATTACKER]: { x: 50, y: 50 }, 'my-team-starter-2': { x: 50, y: 56 }, [DEFENDER]: { x: 50, y: 51 } }), [
      DEFENDER,
    ])

    expectAt(plan, DEFENDER, { x: 50, y: 50 - GAP })
  })

  it('is left alone when exactly the minimum distance away', () => {
    const before = planWith({ [ATTACKER]: { x: 50, y: 50 }, [DEFENDER]: { x: 50, y: 50 + GAP } })

    expect(preventOverlaps(before, [ATTACKER])).toBe(before)
  })
})

describe('the edge of the pitch', () => {
  it('keeps the defender on it, so the attacker moves down instead', () => {
    const before = planWith({ [ATTACKER]: { x: 50, y: 95 }, [DEFENDER]: { x: 50, y: 97 } })

    const plan = preventOverlaps(deepFreeze(withPlayerAt(before, ATTACKER, { x: 50, y: 95 }, true)), [DEFENDER])

    expectAt(plan, DEFENDER, { x: 50, y: 97 })
    expectAt(plan, ATTACKER, { x: 50, y: 97 - GAP })
  })

  it('makes a second defender give way to the attacker who was moved', () => {
    const plan = preventOverlaps(planWith({ [ATTACKER]: { x: 50, y: 95 }, [DEFENDER]: { x: 50, y: 97 }, 'opponent-starter-2': { x: 50, y: 89 } }), [
      DEFENDER,
    ])

    expectAt(plan, ATTACKER, { x: 50, y: 97 - GAP })
    expectAt(plan, 'opponent-starter-2', { x: 50, y: 97 - 2 * GAP })
  })

  it('sends the defender to the nearest clear spot on the pitch when the attacker cannot move down', () => {
    const plan = preventOverlaps(planWith({ [ATTACKER]: { x: 50, y: 4 }, [DEFENDER]: { x: 50, y: 2 } }), [DEFENDER])

    expectAt(plan, ATTACKER, { x: 50, y: 4 })
    expectAt(plan, DEFENDER, { x: 50, y: 4 + GAP })
  })

  it('leaves the overlap when there is no clear spot and the attacker cannot move down', () => {
    const column = Array.from({ length: 11 }, (_, attackerIndex) => [`my-team-sub-${attackerIndex + 1}`, { x: 50, y: 6 + 9 * attackerIndex }])
    const before = planWith({ ...Object.fromEntries(column), [DEFENDER]: { x: 50, y: 4 } })

    expect(preventOverlaps(before, [DEFENDER])).toBe(before)
  })
})

describe('a goalkeeper the app put in goal', () => {
  it('never moves when defending, so the attacker moves down', () => {
    const plan = preventOverlaps(planWith({ 'opponent-goalkeeper': { x: 50, y: 91 }, [ATTACKER]: { x: 50, y: 90 } }), [ATTACKER])

    expectAt(plan, 'opponent-goalkeeper', { x: 50, y: 91 })
    expectAt(plan, ATTACKER, { x: 50, y: 91 - GAP })
  })

  it('never moves when attacking, so the defender moves up even when down is nearer', () => {
    const plan = preventOverlaps(planWith({ 'my-team-goalkeeper': { x: 50, y: 9 }, [DEFENDER]: { x: 50, y: 7 } }), [DEFENDER])

    expectAt(plan, 'my-team-goalkeeper', { x: 50, y: 9 })
    expectAt(plan, DEFENDER, { x: 50, y: 9 + GAP })
  })

  it('is followed by my team defending at the other goal', () => {
    const before = planWith({ 'my-team-goalkeeper': { x: 50, y: 91 }, 'opponent-starter-1': { x: 50, y: 90 } }, { attackingTeam: 'opponent' })

    const plan = preventOverlaps(before, ['opponent-starter-1'])

    expectAt(plan, 'my-team-goalkeeper', { x: 50, y: 91 })
    expectAt(plan, 'opponent-starter-1', { x: 50, y: 91 - GAP })
  })

  it('moves like any other defender once the user has dragged them', () => {
    const before = planWith({ [ATTACKER]: { x: 50, y: 90 } })

    const plan = preventOverlaps(deepFreeze(withPlayerAt(before, 'opponent-goalkeeper', { x: 50, y: 91 }, true)), [ATTACKER])

    expectAt(plan, 'opponent-goalkeeper', { x: 50, y: 90 + GAP })
    expectAt(plan, ATTACKER, { x: 50, y: 90 })
  })
})

describe('overlaps that are left alone', () => {
  it.each<[string, Spots, string[]]>([
    ['the user made between two players the app has not just moved', { [ATTACKER]: { x: 50, y: 50 }, [DEFENDER]: { x: 50, y: 50 } }, []],
    ['between teammates', { [ATTACKER]: { x: 50, y: 50 }, 'my-team-starter-2': { x: 50, y: 50 } }, [ATTACKER, 'my-team-starter-2']],
    ['between a player and the ball', { [DEFENDER]: { x: 50, y: 50 } }, [DEFENDER]],
  ])('include those %s', (_, spots, movedByAppIds) => {
    const before = planWith(spots)

    expect(preventOverlaps(before, movedByAppIds)).toBe(before)
  })

  it('include those with a switched-off player', () => {
    const before = planWith({ [ATTACKER]: { x: 50, y: 50 }, [DEFENDER]: { x: 50, y: 50 } }, { isOpponentOn: false })

    expect(preventOverlaps(before, [ATTACKER, DEFENDER])).toBe(before)
  })
})
