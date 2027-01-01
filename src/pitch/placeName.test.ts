import { describe, expect, it } from 'vitest'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH, toMetres } from '../plan/pitchMeasurements'
import { GRASS_STRIP_AT_SIDES } from './PitchMarkings'
import { NAME_LINE_HEIGHT, NAME_OUTLINE_WIDTH, placeName } from './placeName'
import { PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'

const WIDTH = 300
const SHAPE_EDGE = SHAPE_SIZE / 2
const playerShare = PLAYER_SHARE_OF_PITCH_WIDTH.mobile
const metresPerUnit = (playerShare * PITCH_WIDTH) / SHAPE_SIZE

function place(coordinates: PitchCoordinates, { lineCount = 1 } = {}) {
  return placeName({ coordinates, width: WIDTH, lineCount, playerShare })
}

function findSides(coordinates: PitchCoordinates) {
  const centre = toMetres(coordinates).across + place(coordinates).x * metresPerUnit
  const halfWidth = ((WIDTH + NAME_OUTLINE_WIDTH) / 2) * metresPerUnit

  return { left: centre - halfWidth, right: centre + halfWidth }
}

const acrossAt = (metres: number) => (metres / 68) * 100
const alongAt = (metres: number) => (metres / 105) * 100

describe('keeping a name on the grass', () => {
  it('sits centred under a player with room all round', () => {
    const { x, y } = place({ x: 50, y: 50 })

    expect(x).toBe(0)
    expect(y).toBeGreaterThan(SHAPE_EDGE)
  })

  it('shifts inwards from the left touchline, as far as the edge of the grass', () => {
    expect(findSides({ x: 0, y: 50 }).left).toBeCloseTo(-GRASS_STRIP_AT_SIDES)
  })

  it('shifts inwards from the right touchline, as far as the edge of the grass', () => {
    expect(findSides({ x: 100, y: 50 }).right).toBeCloseTo(PITCH_WIDTH + GRASS_STRIP_AT_SIDES)
  })

  it('stays centred while it fits on the grass, even across a touchline', () => {
    const nearTheLine = { x: acrossAt(5), y: 50 }

    expect(place(nearTheLine).x).toBe(0)
    expect(findSides(nearTheLine).left).toBeLessThan(0)
  })

  it('goes above a player on the bottom goal line', () => {
    expect(place({ x: 50, y: 0 }).y).toBeLessThan(-SHAPE_EDGE)
  })

  it('stays below a player on the top goal line', () => {
    expect(place({ x: 50, y: 100 }).y).toBeGreaterThan(SHAPE_EDGE)
  })

  it('stays below while it fits on the grass, even across the goal line', () => {
    expect(place({ x: 50, y: alongAt(3) }).y).toBeGreaterThan(SHAPE_EDGE)
  })

  it('goes above sooner when it has two lines', () => {
    const coordinates = { x: 50, y: alongAt(4) }

    expect(place(coordinates).y).toBeGreaterThan(SHAPE_EDGE)
    expect(place(coordinates, { lineCount: 2 }).y).toBeLessThan(-SHAPE_EDGE)
  })

  it('keeps the last line next to the player when it is above', () => {
    const coordinates = { x: 50, y: 0 }

    expect(place(coordinates, { lineCount: 2 }).y).toBe(place(coordinates).y - NAME_LINE_HEIGHT)
  })

  it('shifts and goes above in a corner', () => {
    const { x, y } = place({ x: 0, y: 0 })

    expect(x).toBeGreaterThan(0)
    expect(y).toBeLessThan(-SHAPE_EDGE)
  })

  it('allows for the name being bigger against the pitch on mobile', () => {
    const coordinates = { x: 0, y: 50 }
    const onDesktop = placeName({ coordinates, width: WIDTH, lineCount: 1, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.desktop })

    expect(place(coordinates).x).toBeGreaterThan(onDesktop.x)
  })
})
