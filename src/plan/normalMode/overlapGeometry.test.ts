import { describe, expect, it } from 'vitest'
import { fitsOnPitch } from './overlapGeometry'

describe('a player near a goal line', () => {
  it.each([
    [1.82, true],
    [1.81, false],
    [98.18, true],
    [98.19, false],
  ])('at y = %s fits on the pitch: %s', (y, expected) => {
    expect(fitsOnPitch(y)).toBe(expected)
  })
})
