import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH, toMetres } from '../plan/pitchMeasurements'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES } from './PitchMarkings'
import { SHAPE_SIZE } from './shapeSizes'

// A name is measured on the same scale as a shape, which is SHAPE_SIZE wide
export const NAME_SIZE = 46
export const NAME_OUTLINE_WIDTH = 16
export const NAME_LINE_HEIGHT = 50
const FIRST_BASELINE_BELOW = 93
const LAST_BASELINE_ABOVE = -66
// Room for the tails of letters and half of the outline
const DEPTH_UNDER_BASELINE = 18

type NameToPlace = { coordinates: PitchCoordinates; width: number; lineCount: number; playerShare: number }

export function placeName({ coordinates, width, lineCount, playerShare }: NameToPlace): { x: number; y: number } {
  const unitsPerMetre = SHAPE_SIZE / (playerShare * PITCH_WIDTH)
  const { across, along } = toMetres(coordinates)
  const halfWidth = (width + NAME_OUTLINE_WIDTH) / 2
  const furthestLeft = halfWidth - (across + GRASS_STRIP_AT_SIDES) * unitsPerMetre
  const furthestRight = (PITCH_WIDTH + GRASS_STRIP_AT_SIDES - across) * unitsPerMetre - halfWidth
  const heightOfLaterLines = (lineCount - 1) * NAME_LINE_HEIGHT
  const roomBelow = (along + GRASS_STRIP_AT_ENDS) * unitsPerMetre
  const isRoomBelow = FIRST_BASELINE_BELOW + heightOfLaterLines + DEPTH_UNDER_BASELINE <= roomBelow

  return {
    x: Math.min(Math.max(0, furthestLeft), furthestRight),
    y: isRoomBelow ? FIRST_BASELINE_BELOW : LAST_BASELINE_ABOVE - heightOfLaterLines,
  }
}
