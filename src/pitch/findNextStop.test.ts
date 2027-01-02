import { describe, expect, it } from 'vitest'
import { findNextStop } from './findNextStop'

const stops = ['goalkeeper', 'striker', 'ball']

describe('the next player an arrow key goes to', () => {
  it.each([
    { key: 'ArrowRight', from: 'goalkeeper', to: 'striker' },
    { key: 'ArrowDown', from: 'goalkeeper', to: 'striker' },
    { key: 'ArrowLeft', from: 'striker', to: 'goalkeeper' },
    { key: 'ArrowUp', from: 'striker', to: 'goalkeeper' },
    { key: 'Home', from: 'ball', to: 'goalkeeper' },
    { key: 'End', from: 'goalkeeper', to: 'ball' },
  ])('goes from $from to $to on $key', ({ key, from, to }) => {
    expect(findNextStop(stops, from, key)).toBe(to)
  })

  it.each([
    { key: 'ArrowRight', from: 'ball', to: 'goalkeeper' },
    { key: 'ArrowLeft', from: 'goalkeeper', to: 'ball' },
  ])('goes round from $from to $to', ({ key, from, to }) => {
    expect(findNextStop(stops, from, key)).toBe(to)
  })

  it('goes nowhere on any other key', () => {
    expect(findNextStop(stops, 'striker', 'a')).toBeNull()
  })
})
