import { describe, expect, it } from 'vitest'
import { moveByMetres } from '../pitchMeasurements'
import { deepFreeze } from '../testHelpers'
import type { NormalModePlan } from './normalModePlan'
import { moveBall, movePlayer, namePlayer, takePlayerOff } from './playerChanges'
import { findPlayer, newPlan, withPlayerAt } from './testHelpers'

const striker = { position: 'ST', indexFromLeft: 0 } as const

function planWithStriker(): NormalModePlan {
  const plan = newPlan()
  const [first, ...others] = plan.myTeam.starters
  const starters = [{ ...first!, name: 'Sam', position: striker, coordinates: { x: 50, y: 81 } }, ...others]

  return deepFreeze({ ...plan, myTeam: { ...plan.myTeam, starters } })
}

describe('moving a player', () => {
  it('keeps the position label of a dragged starter', () => {
    const plan = movePlayer(planWithStriker(), { playerId: 'my-team-starter-1', coordinates: { x: 20, y: 30 } })

    expect(findPlayer(plan, 'my-team-starter-1')).toEqual({
      id: 'my-team-starter-1',
      name: 'Sam',
      position: striker,
      coordinates: { x: 20, y: 30 },
      isMovedByUser: true,
    })
  })

  it('gives a player from the bench no position label', () => {
    const plan = movePlayer(planWithStriker(), { playerId: 'opponent-starter-2', coordinates: { x: 20, y: 30 } })

    expect(findPlayer(plan, 'opponent-starter-2')).toMatchObject({ position: null, coordinates: { x: 20, y: 30 }, isMovedByUser: true })
  })

  it('changes nothing when they are dropped where they already stand', () => {
    const before = planWithStriker()

    const after = movePlayer(before, { playerId: 'my-team-starter-1', coordinates: { x: 50, y: 81 } })

    expect(after).toEqual(before)
  })

  it('changes nothing when they are dropped back where they stood with only a rounding error', () => {
    const start = { x: 31, y: 27 }
    const before = deepFreeze(withPlayerAt(newPlan(), 'my-team-starter-1', start))
    const outAndBack = moveByMetres(moveByMetres(start, { across: 2, along: 0 }), { across: -2, along: 0 })

    const after = movePlayer(before, { playerId: 'my-team-starter-1', coordinates: outAndBack })

    expect(outAndBack).not.toEqual(start)
    expect(after).toEqual(before)
  })

  it('leaves everyone else alone', () => {
    const before = planWithStriker()

    const after = movePlayer(before, { playerId: 'my-team-sub-1', coordinates: { x: 0, y: 100 } })

    expect(after.myTeam.starters).toEqual(before.myTeam.starters)
    expect(after.opponent).toEqual(before.opponent)
  })

  it.each([
    ['left of the pitch', { x: -1, y: 50 }],
    ['right of the pitch', { x: 101, y: 50 }],
    ['below the pitch', { x: 50, y: -1 }],
    ['above the pitch', { x: 50, y: 101 }],
    ['not a number', { x: Number.NaN, y: 50 }],
  ])('refuses coordinates that are %s', (_, coordinates) => {
    expect(() => movePlayer(planWithStriker(), { playerId: 'my-team-starter-1', coordinates })).toThrow(RangeError)
  })

  it('refuses an unknown player', () => {
    expect(() => movePlayer(planWithStriker(), { playerId: 'my-team-starter-11', coordinates: { x: 50, y: 50 } })).toThrow(RangeError)
  })
})

describe('taking a player off', () => {
  it('sends them to the bench with their name and no position label', () => {
    const plan = takePlayerOff(planWithStriker(), { playerId: 'my-team-starter-1' })

    expect(findPlayer(plan, 'my-team-starter-1')).toEqual({
      id: 'my-team-starter-1',
      name: 'Sam',
      position: null,
      coordinates: null,
      isMovedByUser: false,
    })
  })
})

describe('moving the ball', () => {
  it('puts it where the user chose', () => {
    expect(moveBall(planWithStriker(), { coordinates: { x: 10, y: 90 } }).ball).toEqual({ x: 10, y: 90 })
  })

  it('changes nothing when it is dropped back where it was with only a rounding error', () => {
    const start = { x: 31, y: 27 }
    const before = deepFreeze(newPlan({ ball: start }))
    const outAndBack = moveByMetres(moveByMetres(start, { across: 2, along: 0 }), { across: -2, along: 0 })

    const after = moveBall(before, { coordinates: outAndBack })

    expect(outAndBack).not.toEqual(start)
    expect(after).toEqual(before)
  })

  it('refuses coordinates off the pitch', () => {
    expect(() => moveBall(planWithStriker(), { coordinates: { x: 50, y: 101 } })).toThrow(RangeError)
  })
})

describe('naming a player', () => {
  it('sets the name, with the spaces at both ends removed', () => {
    const plan = namePlayer(planWithStriker(), { playerId: 'opponent-goalkeeper', typedName: '  Alex ' })

    expect(findPlayer(plan, 'opponent-goalkeeper')?.name).toBe('Alex')
  })

  it('removes the name when it is empty', () => {
    const plan = namePlayer(planWithStriker(), { playerId: 'my-team-starter-1', typedName: '  ' })

    expect(findPlayer(plan, 'my-team-starter-1')?.name).toBeNull()
  })
})
