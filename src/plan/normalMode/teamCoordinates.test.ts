import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import { moveToOtherEnd } from '../pitchMeasurements'
import { getGoalkeeperCoordinates, getOutfieldCoordinates } from './teamCoordinates'

describe('a team in a formation', () => {
  it('stands on the in possession starting coordinates when attacking', () => {
    const goalkeeper = getGoalkeeperCoordinates({ isDefending: false })
    const outfield = getOutfieldCoordinates('4-4-2', { isDefending: false })

    expect(goalkeeper).toEqual({ position: { position: 'GK', indexFromLeft: 0 }, coordinates: { x: 50, y: 9 } })
    expect(outfield).toHaveLength(10)
    expect(outfield[0]).toEqual({ position: { position: 'DL', indexFromLeft: 0 }, coordinates: { x: 17, y: 31 } })
    expect(outfield[9]).toEqual({ position: { position: 'ST', indexFromLeft: 1 }, coordinates: { x: 63, y: 81 } })
  })

  it('is turned to face the attack when defending', () => {
    const goalkeeper = getGoalkeeperCoordinates({ isDefending: true })
    const outfield = getOutfieldCoordinates('4-4-2', { isDefending: true })

    expect(goalkeeper.coordinates).toEqual({ x: 50, y: 91 })
    expect(outfield[0]?.coordinates).toEqual({ x: 83, y: 69 })
    expect(outfield[9]?.coordinates).toEqual({ x: 37, y: 19 })
  })

  it('is back where it was after moving to the other end twice', () => {
    for (const { id } of getFormationsForMode('normal')) {
      const goalkeeper = getGoalkeeperCoordinates({ isDefending: false })
      const outfield = getOutfieldCoordinates(id, { isDefending: false })

      for (const { coordinates } of [goalkeeper, ...outfield]) {
        expect(moveToOtherEnd(moveToOtherEnd(coordinates)), id).toEqual(coordinates)
      }
    }
  })

  it('cannot stand in a formation that does not exist', () => {
    expect(() => getOutfieldCoordinates('1-1-8', { isDefending: false })).toThrow(RangeError)
  })
})
