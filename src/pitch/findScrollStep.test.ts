import { describe, expect, it } from 'vitest'
import { findScrollStep } from './findScrollStep'

const BOTTOM = 400

describe('how far the page scrolls while dragging', () => {
  it.each([
    { where: 'in the middle', y: 200, step: 0 },
    { where: 'just clear of the top', y: 48, step: 0 },
    { where: 'just clear of the bottom', y: 352, step: 0 },
    { where: 'halfway into the top', y: 24, step: -6 },
    { where: 'halfway into the bottom', y: 376, step: 6 },
    { where: 'at the top', y: 0, step: -12 },
    { where: 'at the bottom', y: 400, step: 12 },
    { where: 'past the top', y: -50, step: -12 },
    { where: 'past the bottom', y: 500, step: 12 },
    { where: 'barely inside the bottom', y: 353, step: 1 },
  ])('is $step pixels a frame $where', ({ y, step }) => {
    expect(findScrollStep(y, BOTTOM)).toBe(step)
  })
})
