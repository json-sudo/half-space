import { describe, expect, it } from 'vitest'
import { PITCH_LENGTH, PITCH_WIDTH, toCoordinates, toMetres } from '../plan/pitchMeasurements'
import type { TeamId } from '../plan/teamId'
import { GRASS_STRIP_AT_SIDES } from './PitchMarkings'
import { NAME_OUTLINE_WIDTH, placeNames, type NameSpot } from './placeNames'
import { PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'

const WIDTH = 200
const SHAPE_EDGE = SHAPE_SIZE / 2
const playerShare = PLAYER_SHARE_OF_PITCH_WIDTH.mobile
const metresPerUnit = (playerShare * PITCH_WIDTH) / SHAPE_SIZE

type Standing = { id: string; team: TeamId; across: number; along: number }

function standing(id: string, across: number, along: number, team: TeamId = 'myTeam'): Standing {
  return { id, team, across, along }
}

// Metres from the named player, who stands in the middle unless a test says otherwise
const saka = standing('saka', 34, 50)
const near = (id: string, { right = 0, up = 0 }, from = saka) => standing(id, from.across + right, from.along + up)

const under = near('under', { up: -3.5 })
const over = near('over', { up: 3.5 })
const toTheRight = near('toTheRight', { right: 6 })
const toTheLeft = near('toTheLeft', { right: -6 })

type Scene = {
  players: Standing[]
  named?: string[]
  width?: number
  ball?: { across: number; along: number }
  share?: number
  moved?: Standing
  hasArrows?: boolean
}

function place({ players, named = ['saka'], width = WIDTH, ball, share = playerShare, moved, hasArrows = false }: Scene) {
  return placeNames({
    players: players.map(({ id, team, across, along }) => ({ id, team, coordinates: toCoordinates({ across, along }) })),
    names: named.map((id) => ({ id, width })),
    ball: ball ? toCoordinates(ball) : null,
    playerShare: share,
    ...(moved && { movedSince: { id: moved.id, coordinates: toCoordinates(moved), hasArrows } }),
  })
}

function spotOf(scene: Scene, id = 'saka'): NameSpot {
  const spot = place(scene).get(id)
  if (!spot) {
    throw new Error(`No spot for ${id}`)
  }

  return spot
}

const isBelow = ({ y }: NameSpot) => y > SHAPE_EDGE
const isAbove = ({ y }: NameSpot) => y < -SHAPE_EDGE
const isBeside = ({ x, y }: NameSpot) => Math.abs(y) < SHAPE_EDGE && Math.abs(x) > SHAPE_EDGE

function findSides(player: Standing) {
  const centre = toMetres(toCoordinates(player)).across + spotOf({ players: [player], named: [player.id] }, player.id).x * metresPerUnit
  const halfWidth = ((WIDTH + NAME_OUTLINE_WIDTH) / 2) * metresPerUnit

  return { left: centre - halfWidth, right: centre + halfWidth }
}

describe('a name with room around it', () => {
  it('sits centred under its player', () => {
    const spot = spotOf({ players: [saka] })

    expect(spot.x).toBe(0)
    expect(isBelow(spot)).toBe(true)
  })

  it('shifts inwards from the left touchline, as far as the edge of the grass', () => {
    expect(findSides(standing('saka', 0, 50)).left).toBeCloseTo(-GRASS_STRIP_AT_SIDES)
  })

  it('shifts inwards from the right touchline, as far as the edge of the grass', () => {
    expect(findSides(standing('saka', PITCH_WIDTH, 50)).right).toBeCloseTo(PITCH_WIDTH + GRASS_STRIP_AT_SIDES)
  })

  it('stays centred while it fits on the grass, even across a touchline', () => {
    const nearTheLine = standing('saka', 3, 50)

    expect(spotOf({ players: [nearTheLine] }).x).toBe(0)
    expect(findSides(nearTheLine).left).toBeLessThan(0)
  })

  it('goes above a player on the bottom goal line', () => {
    expect(isAbove(spotOf({ players: [standing('saka', 34, 0)] }))).toBe(true)
  })

  it('stays below a player on the top goal line', () => {
    expect(isBelow(spotOf({ players: [standing('saka', 34, PITCH_LENGTH)] }))).toBe(true)
  })

  it('allows for the name being bigger against the pitch on mobile', () => {
    const players = [standing('saka', 0, 50)]

    expect(spotOf({ players }).x).toBeGreaterThan(spotOf({ players, share: PLAYER_SHARE_OF_PITCH_WIDTH.desktop }).x)
  })
})

describe('a name that would overlap another player', () => {
  it('goes above its own player', () => {
    const spot = spotOf({ players: [saka, under] })

    expect(spot.x).toBe(0)
    expect(isAbove(spot)).toBe(true)
  })

  it('goes to the right on screen when above is taken too, though the left is also clear', () => {
    const spot = spotOf({ players: [saka, under, over] })

    expect(isBeside(spot)).toBe(true)
    expect(spot.x).toBeGreaterThan(0)
  })

  it('goes to the left when the right is taken too', () => {
    const spot = spotOf({ players: [saka, under, over, toTheRight] })

    expect(isBeside(spot)).toBe(true)
    expect(spot.x).toBeLessThan(0)
  })

  it('stays under its player when there is nowhere clear', () => {
    const spot = spotOf({ players: [saka, under, over, toTheRight, toTheLeft] })

    expect(spot).toEqual(spotOf({ players: [saka] }))
  })

  it('is as far from its own player at the side as it is underneath', () => {
    const toGlyphs = spotOf({ players: [saka, under, over] }).x - WIDTH / 2 - SHAPE_EDGE

    expect(toGlyphs).toBe(11)
  })

  it('does not go off the grass', () => {
    const onTheRight = standing('saka', PITCH_WIDTH - 3, 50)
    const players = [onTheRight, near('under', { up: -3.5 }, onTheRight), near('over', { up: 3.5 }, onTheRight)]

    expect(spotOf({ players }).x).toBeLessThan(0)
  })

  it('goes beside a player on the top goal line, where there is no grass above', () => {
    const onTheLine = standing('saka', 34, PITCH_LENGTH)

    expect(isBeside(spotOf({ players: [onTheLine, near('under', { up: -3.5 }, onTheLine)] }))).toBe(true)
  })

  it('allows for the corners of an opponent, which reach further than a circle', () => {
    const endOfTheLettersBelow = { across: WIDTH / 2, down: 103 }
    const atTheCorner = {
      right: (endOfTheLettersBelow.across + 40) * metresPerUnit,
      up: -(endOfTheLettersBelow.down + 40) * metresPerUnit,
    }
    const circle = near('corner', atTheCorner)
    const square = { ...circle, team: 'opponent' as const }

    expect(isBelow(spotOf({ players: [saka, circle] }))).toBe(true)
    expect(isBelow(spotOf({ players: [saka, square] }))).toBe(false)
  })

  it('counts only the letters, because players hide the outline around them', () => {
    const left = near('left', { right: -13 })
    const right = near('right', { right: 13 })

    const spot = spotOf({ players: [saka, left, right], named: ['left', 'saka'], width: 570 })

    expect(isAbove(spot)).toBe(true)
  })
})

describe('the ball', () => {
  it('is kept clear of', () => {
    expect(isAbove(spotOf({ players: [saka], ball: { across: 34, along: 46.5 } }))).toBe(true)
  })

  it('does not move a name that it does not touch', () => {
    expect(isBelow(spotOf({ players: [saka], ball: { across: 34, along: 40 } }))).toBe(true)
  })
})

describe('two names that run into each other', () => {
  const rice = near('rice', { right: 6 })

  it('leaves the first in the order, and moves the later one', () => {
    const spots = place({ players: [saka, rice], named: ['saka', 'rice'] })

    expect(spots.get('saka')).toEqual(spotOf({ players: [saka] }))
    expect(isAbove(spots.get('rice') ?? { x: 0, y: 0 })).toBe(true)
  })

  it('goes by the order given', () => {
    const spots = place({ players: [saka, rice], named: ['rice', 'saka'] })

    expect(isBelow(spots.get('rice') ?? { x: 0, y: 0 })).toBe(true)
    expect(isAbove(spots.get('saka') ?? { x: 0, y: 0 })).toBe(true)
  })

  it('leaves both where they are when the later one has nowhere to go', () => {
    const players = [saka, rice, near('over', { up: 3.5 }, rice), near('beyond', { right: 6 }, rice)]

    const spots = place({ players, named: ['saka', 'rice'] })

    expect(isBelow(spots.get('saka') ?? { x: 0, y: 0 })).toBe(true)
    expect(isBelow(spots.get('rice') ?? { x: 0, y: 0 })).toBe(true)
  })

  it('never moves a name onto another one', () => {
    const higherUp = near('higherUp', { up: 7 })

    const spot = spotOf({ players: [saka, under, higherUp], named: ['saka', 'higherUp'] })

    expect(isBeside(spot)).toBe(true)
  })
})

describe('a name on the move', () => {
  const inSpace = standing('saka', 20, 75)

  it('stays under its player', () => {
    expect(spotOf({ players: [saka], moved: inSpace })).toEqual(spotOf({ players: [saka] }))
  })

  it('stays above its player after they leave the one it was avoiding', () => {
    expect(isAbove(spotOf({ players: [saka, under], moved: inSpace }))).toBe(true)
  })

  it('stays beside its player after they leave the crowd', () => {
    const players = [saka, under, over]

    expect(spotOf({ players, moved: inSpace })).toEqual(spotOf({ players }))
  })

  it('does not dodge a player it is taken onto', () => {
    const waiting = standing('waiting', 20, 71.5)

    expect(isBelow(spotOf({ players: [saka, waiting], moved: inSpace }))).toBe(true)
    expect(isAbove(spotOf({ players: [inSpace, waiting] }))).toBe(true)
  })

  it('goes to the usual spot when there is no grass above', () => {
    expect(isBelow(spotOf({ players: [saka, under], moved: standing('saka', 34, PITCH_LENGTH) }))).toBe(true)
  })

  it('goes to the usual spot when there is no grass beside', () => {
    const spot = spotOf({ players: [saka, under, over], moved: standing('saka', PITCH_WIDTH, 75) })

    expect(isBelow(spot)).toBe(true)
    expect(spot.x).toBeLessThan(0)
  })

  it('goes above a player taken to the bottom goal line', () => {
    expect(isAbove(spotOf({ players: [saka], moved: standing('saka', 34, 0) }))).toBe(true)
  })

  it('stays above a player taken up from the bottom goal line', () => {
    expect(isAbove(spotOf({ players: [standing('saka', 34, 0)], moved: inSpace }))).toBe(true)
  })

  it('stays above, shifted inwards, by a touchline', () => {
    const spot = spotOf({ players: [saka, under], moved: standing('saka', 0, 50) })

    expect(isAbove(spot)).toBe(true)
    expect(spot.x).toBeGreaterThan(0)
  })

  it('is centred again once its player leaves the touchline', () => {
    expect(spotOf({ players: [standing('saka', 0, 50)], moved: inSpace }).x).toBe(0)
  })

  it('leaves every other name where it was', () => {
    const rice = standing('rice', 54, 50)
    const underRice = standing('saka', 54, 46.5)
    const scene = { players: [saka, rice], named: ['rice'] }

    expect(isBelow(spotOf({ ...scene, moved: underRice }, 'rice'))).toBe(true)
    expect(isAbove(spotOf({ players: [underRice, rice], named: ['rice'] }, 'rice'))).toBe(true)
  })
})

const heldSpot = (moved: Standing) => spotOf({ players: [moved], moved, hasArrows: true }, moved.id)
const draggedSpot = (moved: Standing) => spotOf({ players: [moved], moved }, moved.id)

describe('the name of a player with arrows round them', () => {
  // In the units of a player, how far from their middle the arrows reach, and the letters from the baseline
  const ARROW_REACH = 91
  const LETTER_HEIGHT = 32
  const LETTER_DEPTH = 10

  it('stands past the bottom arrow when it was below them', () => {
    expect(heldSpot(saka).y - LETTER_HEIGHT).toBeGreaterThan(ARROW_REACH)
    expect(heldSpot(saka).x).toBe(draggedSpot(saka).x)
  })

  it('stands past the top arrow when it was above them', () => {
    const onTheGoalLine = standing('saka', 34, 0)

    expect(isAbove(draggedSpot(onTheGoalLine))).toBe(true)
    expect(heldSpot(onTheGoalLine).y + LETTER_DEPTH).toBeLessThan(-ARROW_REACH)
  })

  it('stands past the arrow at the side when it was beside them', () => {
    const crowded = [saka, under, over]
    const before = spotOf({ players: crowded })
    const after = spotOf({ players: crowded, moved: saka, hasArrows: true })

    expect(isBeside(before)).toBe(true)
    expect(Math.abs(after.x) - WIDTH / 2).toBeGreaterThan(ARROW_REACH)
    expect(Math.sign(after.x)).toBe(Math.sign(before.x))
    expect(after.y).toBe(before.y)
  })

  it('goes above them when there is no room further below', () => {
    const nearTheGoalLine = standing('saka', 34, 3.6)

    expect(isBelow(draggedSpot(nearTheGoalLine))).toBe(true)
    expect(heldSpot(nearTheGoalLine).y + LETTER_DEPTH).toBeLessThan(-ARROW_REACH)
  })
})
