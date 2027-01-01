import { expect, it } from 'vitest'
import { guard, makeGuardedChange } from './makeGuardedChange'

function add(total: number, amount: number): number {
  if (amount < 0) {
    throw new RangeError('Totals only go up')
  }
  return total + amount
}

it('makes a change', () => {
  expect(makeGuardedChange(guard(1), 2, add)).toEqual({ value: 3, failedChange: null })
})

it('gives back the same object when nothing changed, so nothing is drawn again', () => {
  const guarded = guard(1)

  expect(makeGuardedChange(guarded, 0, add)).toBe(guarded)
})

it('keeps the value from before a change that fails, and remembers why', () => {
  expect(makeGuardedChange(guard(1), -1, add)).toEqual({ value: 1, failedChange: { error: new RangeError('Totals only go up') } })
})

it('still remembers a failed change after later changes', () => {
  const failed = makeGuardedChange(guard(1), -1, add)

  expect(makeGuardedChange(failed, 2, add)).toEqual({ value: 3, failedChange: failed.failedChange })
})
