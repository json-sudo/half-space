import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH, toMetres } from './pitchMeasurements'

// The centre is as wide as the six-yard box
const CENTRE_WIDTH = 18.3
// The half-spaces reach the edges of the penalty area
const PENALTY_AREA_WIDTH = 40.3
const THIRD_LENGTH = PITCH_LENGTH / 3
// Without it, rounding can put a spot that is on an edge on the wrong side of it
const TOLERANCE = 1e-9

export type Strip = 'left' | 'leftHalfSpace' | 'centre' | 'rightHalfSpace' | 'right'

export type Third = 'defensive' | 'middle' | 'final'

export type Zone = { strip: Strip; third: Third }

function findStrip(across: number): Strip {
  const fromCentre = across - PITCH_WIDTH / 2
  if (Math.abs(fromCentre) <= CENTRE_WIDTH / 2 + TOLERANCE) return 'centre'

  const isLeft = fromCentre < 0
  if (Math.abs(fromCentre) <= PENALTY_AREA_WIDTH / 2 + TOLERANCE) return isLeft ? 'leftHalfSpace' : 'rightHalfSpace'

  return isLeft ? 'left' : 'right'
}

function findThird(along: number): Third {
  if (along <= THIRD_LENGTH + TOLERANCE) return 'defensive'
  if (along <= 2 * THIRD_LENGTH + TOLERANCE) return 'middle'

  return 'final'
}

export function findZone(fromMySide: PitchCoordinates): Zone {
  const { across, along } = toMetres(fromMySide)

  return { strip: findStrip(across), third: findThird(along) }
}
