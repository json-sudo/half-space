import { describe, expect, it } from 'vitest'
import { BALL_ID } from './Ball'
import { findPicked, type PickableShape } from './findPicked'

function player(id: string, x: number, y: number, halfSize = 11): PickableShape {
  return { id, centre: { x, y }, halfSize, cornerRadius: halfSize }
}

function square(id: string, x: number, y: number): PickableShape {
  return { id, centre: { x, y }, halfSize: 20, cornerRadius: 10 }
}

const ball = (x: number, y: number) => player(BALL_ID, x, y, 7)

const saka = player('saka', 100, 100)
const rice = player('rice', 140, 100)

describe('the player a press picks', () => {
  it.each([
    { where: 'on their shape', x: 104, picked: 'saka' },
    { where: '22px from their centre', x: 78, picked: 'saka' },
    { where: 'beyond 22px', x: 77, picked: null },
    { where: 'between two, nearer the second', x: 121, picked: 'rice' },
  ])('is the nearest one, $where', ({ x, picked }) => {
    expect(findPicked([saka, rice], { x, y: 100 }, null)).toBe(picked)
  })

  it('counts a press on a large shape that is further than 22px from its centre', () => {
    expect(findPicked([player('saka', 100, 100, 30)], { x: 128, y: 100 }, null)).toBe('saka')
  })

  it('counts the corners of a rounded square', () => {
    expect(findPicked([square('saka', 100, 100)], { x: 116, y: 116 }, null)).toBe('saka')
  })

  it('is the ball when the press is on the ball, however near a player is', () => {
    expect(findPicked([saka, ball(108, 100)], { x: 102, y: 100 }, null)).toBe(BALL_ID)
  })

  it('is whichever is nearer when the press is on a player and beside the ball', () => {
    const shapes = [saka, ball(112, 100)]

    expect(findPicked(shapes, { x: 92, y: 100 }, 'saka')).toBe('saka')
    expect(findPicked(shapes, { x: 104, y: 108 }, 'saka')).toBe('saka')
    expect(findPicked([player('saka', 100, 100, 30), ball(112, 100)], { x: 120, y: 108 }, 'saka')).toBe(BALL_ID)
  })

  it('is the one pressed when two are just as near', () => {
    const under = player('under', 100, 100)

    expect(findPicked([saka, under], { x: 103, y: 100 }, 'under')).toBe('under')
    expect(findPicked([saka, ball(100, 100)], { x: 109, y: 100 }, 'saka')).toBe('saka')
  })

  it('is the owner of a name pressed, even within reach of another player', () => {
    expect(findPicked([saka, rice], { x: 125, y: 110 }, 'saka')).toBe('saka')
  })

  it('is the player whose shape is pressed, not the owner of a name beneath it', () => {
    expect(findPicked([saka, rice], { x: 138, y: 100 }, 'rice')).toBe('rice')
  })

  it('is nobody on an empty pitch', () => {
    expect(findPicked([], { x: 100, y: 100 }, null)).toBe(null)
  })
})
