import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH, toMetres } from '../plan/pitchMeasurements'
import type { TeamId } from '../plan/teamId'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES } from './PitchMarkings'
import { type Box, doesShapeOverlap, type Point, type Shape } from './shapeGeometry'
import { BALL_SHARE_OF_PITCH_WIDTH, OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'

// A name is measured on the same scale as a shape, which is SHAPE_SIZE wide
export const NAME_SIZE = 46
export const NAME_OUTLINE_WIDTH = 16
const BASELINE_BELOW = 93
const BASELINE_ABOVE = -66
// Puts the middle of the capital letters level with the middle of the player
const BASELINE_BESIDE = 16
// The same gap as between a player and the name under them
const DISTANCE_BESIDE = 11
// Room for capital letters
const LETTER_HEIGHT = 32
// Room for the tails of letters
const LETTER_DEPTH = 10
const OUTLINE_REACH = NAME_OUTLINE_WIDTH / 2
// How much further a name stands from a player with arrows round them, so that all four show
const ARROW_CLEARANCE = 39

export type NameSpot = { x: number; y: number }

type OwnedShape = Shape & { ownerId: string | null }
type Name = { id: string; centre: Point; width: number; spot: NameSpot }
type Surroundings = { shapes: readonly OwnedShape[]; grass: Box }

type Scene = {
  players: readonly { id: string; team: TeamId; coordinates: PitchCoordinates }[]
  names: readonly { id: string; width: number }[]
  ball: PitchCoordinates | null
  playerShare: number
  movedSince?: { id: string; coordinates: PitchCoordinates; hasArrows: boolean }
}

function toUnits(coordinates: PitchCoordinates, unitsPerMetre: number): Point {
  const { across, along } = toMetres(coordinates)

  return { x: across * unitsPerMetre, y: (PITCH_LENGTH - along) * unitsPerMetre }
}

function findGrass(unitsPerMetre: number): Box {
  return {
    left: -GRASS_STRIP_AT_SIDES * unitsPerMetre,
    right: (PITCH_WIDTH + GRASS_STRIP_AT_SIDES) * unitsPerMetre,
    top: -GRASS_STRIP_AT_ENDS * unitsPerMetre,
    bottom: (PITCH_LENGTH + GRASS_STRIP_AT_ENDS) * unitsPerMetre,
  }
}

function listShapes({ players, ball, playerShare }: Scene, unitsPerMetre: number): OwnedShape[] {
  const halfPlayer = SHAPE_SIZE / 2
  const ballRadius = halfPlayer * (BALL_SHARE_OF_PITCH_WIDTH / playerShare)
  const playerShapes = players.map(({ id, team, coordinates }) => ({
    ownerId: id,
    centre: toUnits(coordinates, unitsPerMetre),
    halfSize: halfPlayer,
    cornerRadius: team === 'opponent' ? OPPONENT_CORNER_SHARE * SHAPE_SIZE : halfPlayer,
  }))
  if (!ball) return playerShapes

  return [...playerShapes, { ownerId: null, centre: toUnits(ball, unitsPerMetre), halfSize: ballRadius, cornerRadius: ballRadius }]
}

function lettersAt({ centre, width }: Omit<Name, 'id' | 'spot'>, spot: NameSpot): Box {
  return {
    left: centre.x + spot.x - width / 2,
    right: centre.x + spot.x + width / 2,
    top: centre.y + spot.y - LETTER_HEIGHT,
    bottom: centre.y + spot.y + LETTER_DEPTH,
  }
}

function outlineAt(name: Omit<Name, 'id' | 'spot'>, spot: NameSpot): Box {
  const { left, right, top, bottom } = lettersAt(name, spot)

  return { left: left - OUTLINE_REACH, right: right + OUTLINE_REACH, top: top - OUTLINE_REACH, bottom: bottom + OUTLINE_REACH }
}

function isInside(box: Box, outer: Box): boolean {
  return box.left >= outer.left && box.right <= outer.right && box.top >= outer.top && box.bottom <= outer.bottom
}

function doBoxesOverlap(first: Box, second: Box): boolean {
  return first.left < second.right && second.left < first.right && first.top < second.bottom && second.top < first.bottom
}

function findHomeSpot({ centre, width }: Omit<Name, 'id' | 'spot'>, grass: Box): NameSpot {
  const halfWidth = width / 2 + OUTLINE_REACH
  const isRoomBelow = centre.y + BASELINE_BELOW + LETTER_DEPTH + OUTLINE_REACH <= grass.bottom

  return {
    x: Math.min(Math.max(0, grass.left + halfWidth - centre.x), grass.right - halfWidth - centre.x),
    y: isRoomBelow ? BASELINE_BELOW : BASELINE_ABOVE,
  }
}

function listSpotsToMoveTo({ width, spot }: Name): NameSpot[] {
  const beside = SHAPE_SIZE / 2 + DISTANCE_BESIDE + width / 2

  return [
    { x: spot.x, y: BASELINE_ABOVE },
    { x: beside, y: BASELINE_BESIDE },
    { x: -beside, y: BASELINE_BESIDE },
  ]
}

function findSpot(names: readonly Name[], name: Name, nameIndex: number, { shapes, grass }: Surroundings): NameSpot {
  const isClear = (spot: NameSpot, namesToAvoid: readonly Name[]) => {
    const letters = lettersAt(name, spot)
    const outline = outlineAt(name, spot)

    return (
      shapes.every((shape) => shape.ownerId === name.id || !doesShapeOverlap(shape, letters)) &&
      namesToAvoid.every((other) => !doBoxesOverlap(outline, outlineAt(other, other.spot)))
    )
  }
  if (isClear(name.spot, names.slice(0, nameIndex))) return name.spot

  const otherNames = names.filter((other) => other !== name)
  const clearSpot = listSpotsToMoveTo(name).find((spot) => isInside(outlineAt(name, spot), grass) && isClear(spot, otherNames))

  return clearSpot ?? name.spot
}

function isRoomAtHeight(name: Omit<Name, 'id' | 'spot'>, y: number, grass: Box): boolean {
  const { top, bottom } = outlineAt(name, { x: 0, y })

  return top >= grass.top && bottom <= grass.bottom
}

function keepSideWhileOnGrass(name: Name, grass: Box): NameSpot {
  const { spot } = name
  const home = findHomeSpot(name, grass)
  if (spot.y === BASELINE_BESIDE) return isInside(outlineAt(name, spot), grass) ? spot : home

  return isRoomAtHeight(name, spot.y, grass) ? { x: home.x, y: spot.y } : home
}

function pushOut({ x, y }: NameSpot): NameSpot {
  if (y === BASELINE_BESIDE) return { x: x + Math.sign(x) * ARROW_CLEARANCE, y }

  return { x, y: y + Math.sign(y) * ARROW_CLEARANCE }
}

function standClearOfArrows(name: Name, grass: Box): NameSpot {
  const { x } = findHomeSpot(name, grass)
  const wanted = pushOut(name.spot)
  const spots = [wanted, pushOut({ x, y: BASELINE_BELOW }), pushOut({ x, y: BASELINE_ABOVE })]

  return spots.find((spot) => isInside(outlineAt(name, spot), grass)) ?? wanted
}

export function placeNames(scene: Scene): ReadonlyMap<string, NameSpot> {
  const unitsPerMetre = SHAPE_SIZE / (scene.playerShare * PITCH_WIDTH)
  const surroundings = { shapes: listShapes(scene, unitsPerMetre), grass: findGrass(unitsPerMetre) }
  const namesAtHome = scene.names.flatMap(({ id, width }) => {
    const player = scene.players.find((candidate) => candidate.id === id)
    if (!player) return []

    const measured = { id, width, centre: toUnits(player.coordinates, unitsPerMetre) }

    return [{ ...measured, spot: findHomeSpot(measured, surroundings.grass) }]
  })
  const settled = namesAtHome.reduce<readonly Name[]>(
    (names, name, nameIndex) => names.with(nameIndex, { ...name, spot: findSpot(names, name, nameIndex, surroundings) }),
    namesAtHome,
  )

  const { movedSince } = scene
  const shown = settled.map((name) => {
    if (name.id !== movedSince?.id) return name
    const moved = { ...name, centre: toUnits(movedSince.coordinates, unitsPerMetre) }
    const kept = { ...moved, spot: keepSideWhileOnGrass(moved, surroundings.grass) }

    return movedSince.hasArrows ? { ...kept, spot: standClearOfArrows(kept, surroundings.grass) } : kept
  })

  return new Map(shown.map(({ id, spot }) => [id, spot]))
}
