import { describe, expect, it } from 'vitest'
import { toCoordinates } from './pitchMeasurements'
import { deepFreeze } from './testHelpers'
import { findZone } from './zones'

function findZoneAtMetres(across: number, along: number) {
  return findZone(deepFreeze(toCoordinates({ across, along })))
}

describe('the strip a spot is in', () => {
  it.each([
    [0, 'left'],
    [13.84, 'left'],
    [13.85, 'leftHalfSpace'],
    [13.86, 'leftHalfSpace'],
    [24.84, 'leftHalfSpace'],
    [24.85, 'centre'],
    [24.86, 'centre'],
    [43.14, 'centre'],
    [43.15, 'centre'],
    [43.16, 'rightHalfSpace'],
    [54.14, 'rightHalfSpace'],
    [54.15, 'rightHalfSpace'],
    [54.16, 'right'],
    [68, 'right'],
  ])('at %s metres from my team’s left is %s', (across, strip) => {
    expect(findZoneAtMetres(across, 50).strip).toBe(strip)
  })
})

describe('the third a spot is in', () => {
  it.each([
    [0, 'defensive'],
    [34.99, 'defensive'],
    [35, 'defensive'],
    [35.01, 'middle'],
    [69.99, 'middle'],
    [70, 'middle'],
    [70.01, 'final'],
    [105, 'final'],
  ])('at %s metres from my goal line is %s', (along, third) => {
    expect(findZoneAtMetres(34, along).third).toBe(third)
  })
})

describe('a spot that rounding has left just past an edge', () => {
  const past = 1e-12

  it.each([
    [13.85 - past, 50, 'leftHalfSpace', 'middle'],
    [24.85 - past, 50, 'centre', 'middle'],
    [43.15 + past, 50, 'centre', 'middle'],
    [54.15 + past, 50, 'rightHalfSpace', 'middle'],
    [34, 35 + past, 'centre', 'defensive'],
    [34, 70 + past, 'centre', 'middle'],
  ])('at %s across and %s along still counts as on it', (across, along, strip, third) => {
    expect(findZoneAtMetres(across, along)).toEqual({ strip, third })
  })
})

describe('the zones', () => {
  it('are the 15 places where a strip meets a third', () => {
    const zones = [7, 19, 34, 49, 61].flatMap((across) => [17, 52, 87].map((along) => findZoneAtMetres(across, along)))

    expect(new Set(zones.map(({ strip, third }) => `${strip} ${third}`)).size).toBe(15)
  })
})
