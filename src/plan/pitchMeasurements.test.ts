import { describe, expect, it } from 'vitest'
import { getDistance, getMetresBetween, moveByMetres, moveToOtherEnd, stopAtPitchLines, toCoordinates, toMetres } from './pitchMeasurements'
import { deepFreeze } from './testHelpers'

describe('a spot on the pitch in metres', () => {
  it('is measured across from the team’s left and along from its own goal line', () => {
    expect(toMetres({ x: 0, y: 0 })).toEqual({ across: 0, along: 0 })
    expect(toMetres({ x: 100, y: 100 })).toEqual({ across: 68, along: 105 })
    expect(toMetres({ x: 25, y: 20 })).toEqual({ across: 17, along: 21 })
  })

  it('turns back into the same coordinates', () => {
    expect(toCoordinates({ across: 17, along: 21 })).toEqual({ x: 25, y: 20 })
  })
})

describe('the metres from one spot to another', () => {
  it('are positive towards the team’s right and the far goal line', () => {
    expect(getMetresBetween({ x: 50, y: 50 }, { x: 25, y: 70 })).toEqual({ across: -17, along: 21 })
  })

  it('give a distance on a 68 x 105 pitch, not on the 0 to 100 scale', () => {
    expect(getDistance({ x: 0, y: 50 }, { x: 100, y: 50 })).toBe(68)
    expect(getDistance({ x: 50, y: 0 }, { x: 50, y: 100 })).toBe(105)
    expect(getDistance({ x: 0, y: 0 }, toCoordinates({ across: 3, along: 4 }))).toBeCloseTo(5, 10)
  })
})

describe('moving a spot by metres', () => {
  it('goes towards the team’s right and the far goal line', () => {
    expect(moveByMetres(deepFreeze({ x: 50, y: 50 }), { across: 17, along: 21 })).toEqual({ x: 75, y: 70 })
  })

  it('goes the other way with negative metres', () => {
    expect(moveByMetres({ x: 50, y: 50 }, { across: -17, along: -21 })).toEqual({ x: 25, y: 30 })
  })

  it('stays exactly where it was with no metres to move', () => {
    expect(moveByMetres({ x: 17, y: 31 }, { across: 0, along: 0 })).toEqual({ x: 17, y: 31 })
  })

  it.each([
    ['left touchline', { across: -100, along: 0 }, { x: 0, y: 50 }],
    ['right touchline', { across: 100, along: 0 }, { x: 100, y: 50 }],
    ['team’s own goal line', { across: 0, along: -200 }, { x: 50, y: 0 }],
    ['far goal line', { across: 0, along: 200 }, { x: 50, y: 100 }],
  ])('stops at the %s', (_, metres, expected) => {
    expect(moveByMetres({ x: 50, y: 50 }, metres)).toEqual(expected)
  })

  it('still slides along a line it has reached', () => {
    expect(moveByMetres({ x: 100, y: 50 }, { across: 2, along: 21 })).toEqual({ x: 100, y: 70 })
  })
})

describe('the matching spot at the other end', () => {
  it('is half a turn away', () => {
    expect(moveToOtherEnd(deepFreeze({ x: 17, y: 31 }))).toEqual({ x: 83, y: 69 })
  })
})

describe('keeping a spot on the pitch', () => {
  it.each([
    { spot: { x: 40, y: 60 }, kept: { x: 40, y: 60 } },
    { spot: { x: 0, y: 100 }, kept: { x: 0, y: 100 } },
    { spot: { x: -3, y: 104 }, kept: { x: 0, y: 100 } },
    { spot: { x: 130, y: -8 }, kept: { x: 100, y: 0 } },
  ])('stops $spot at the lines', ({ spot, kept }) => {
    expect(stopAtPitchLines(deepFreeze(spot))).toEqual(kept)
  })
})
