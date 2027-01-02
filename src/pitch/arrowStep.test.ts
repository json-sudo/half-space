import { describe, expect, it } from 'vitest'
import { readKeyStep, stepTowards } from './arrowStep'

describe('an arrow step', () => {
  it.each([
    { direction: 'up', across: 0, along: 2 },
    { direction: 'down', across: 0, along: -2 },
    { direction: 'left', across: -2, along: 0 },
    { direction: 'right', across: 2, along: 0 },
  ] as const)('is 2 metres $direction on screen', ({ direction, across, along }) => {
    const step = stepTowards(direction)

    expect(step.across).toBeCloseTo(across)
    expect(step.along).toBeCloseTo(along)
  })

  it('is 10 metres with Shift', () => {
    expect(readKeyStep({ key: 'ArrowRight', shiftKey: true })?.across).toBe(10)
    expect(readKeyStep({ key: 'ArrowRight', shiftKey: false })?.across).toBe(2)
  })

  it('is not there for any other key', () => {
    expect(readKeyStep({ key: 'Home', shiftKey: false })).toBeNull()
  })
})
