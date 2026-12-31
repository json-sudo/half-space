import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testHelpers'
import {
  createNormalModeHistory,
  normalModeHistoryReducer,
  removeUnreachableSteps,
  type NormalModeHistory,
  type NormalModeHistoryChange,
} from './normalModeHistory'
import { newPlan } from './testHelpers'

const chooseFormation = { type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' } as const
const clear = { type: 'clear' } as const
const reset = { type: 'reset' } as const
const undo = { type: 'undo' } as const
const redo = { type: 'redo' } as const

function moveBallTo(x: number): NormalModeHistoryChange {
  return { type: 'moveBall', coordinates: { x, y: 10 } }
}

function apply(history: NormalModeHistory, ...changes: readonly NormalModeHistoryChange[]): NormalModeHistory {
  return changes.reduce((current, change) => deepFreeze(normalModeHistoryReducer(current, change)), history)
}

function startWith(...changes: readonly NormalModeHistoryChange[]): NormalModeHistory {
  return apply(deepFreeze(createNormalModeHistory(newPlan())), ...changes)
}

function repeat(change: NormalModeHistoryChange, times: number): NormalModeHistoryChange[] {
  return Array.from({ length: times }, () => change)
}

function countSteps(history: NormalModeHistory, change: typeof undo | typeof redo): number {
  const next = normalModeHistoryReducer(history, change)

  return next === history ? 0 : 1 + countSteps(next, change)
}

function countReachable(history: NormalModeHistory) {
  const reachable = deepFreeze(removeUnreachableSteps(history))

  return { undo: countSteps(reachable, undo), redo: countSteps(reachable, redo) }
}

describe('undo and redo', () => {
  it('restores the plan from before the last change, then puts the change back', () => {
    const changed = startWith(moveBallTo(1), moveBallTo(2))

    const undone = apply(changed, undo)
    const redone = apply(undone, redo)

    expect(undone.plan.ball.x).toBe(1)
    expect(redone.plan).toEqual(changed.plan)
  })

  it.each([undo, redo])('returns the same history when there is nothing to $type', (change) => {
    const history = startWith()

    expect(normalModeHistoryReducer(history, change)).toBe(history)
  })

  it('keeps the last 50 changes', () => {
    const moves = Array.from({ length: 51 }, (_, index) => moveBallTo(index + 1))
    const changed = startWith(...moves)

    const undone = apply(changed, ...repeat(undo, 50))

    expect(undone.plan.ball.x).toBe(1)
    expect(normalModeHistoryReducer(undone, undo)).toBe(undone)
    expect(apply(undone, ...repeat(redo, 50)).plan).toEqual(changed.plan)
  })

  it('records nothing and keeps the redo steps when a change has no effect', () => {
    const history = startWith(moveBallTo(1), moveBallTo(2), undo)

    expect(normalModeHistoryReducer(history, moveBallTo(1))).toBe(history)
  })

  it('clears the redo steps on a new change', () => {
    const history = startWith(moveBallTo(1), moveBallTo(2), undo, moveBallTo(3))

    expect(normalModeHistoryReducer(history, redo)).toBe(history)
  })
})

describe('removing the steps that cannot be reached after a reload', () => {
  it.each([
    ['Clear', [chooseFormation, clear]],
    ['Reset', [chooseFormation, moveBallTo(1), reset]],
  ])('keeps only the undo steps after the last %s', (_, changes) => {
    const history = startWith(...changes, moveBallTo(2), moveBallTo(3))

    expect(countReachable(history)).toEqual({ undo: 2, redo: 0 })
  })

  it.each([
    ['Clear', [chooseFormation, clear], 3],
    ['Reset', [chooseFormation, moveBallTo(1), reset], 4],
  ])('keeps only the redo steps before the next %s', (_, changes, stepsBeforeIt) => {
    const all = [moveBallTo(2), moveBallTo(3), ...changes, moveBallTo(4)]
    const history = startWith(...all, ...repeat(undo, all.length))

    expect(countReachable(history)).toEqual({ undo: 0, redo: stepsBeforeIt })
  })

  it('stops both ways when there is one on each side', () => {
    const history = startWith(chooseFormation, clear, moveBallTo(1), moveBallTo(2), chooseFormation, clear, undo, undo, undo)

    expect(countReachable(history)).toEqual({ undo: 1, redo: 2 })
  })

  it('keeps every step when there is neither', () => {
    const history = startWith(moveBallTo(1), moveBallTo(2), moveBallTo(3), undo)

    expect(countReachable(history)).toEqual({ undo: 2, redo: 1 })
  })
})
