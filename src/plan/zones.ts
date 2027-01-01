import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PENALTY_AREA_WIDTH, PITCH_LENGTH, PITCH_WIDTH, SIX_YARD_BOX_WIDTH, toMetres } from './pitchMeasurements'

const THIRD_LENGTH = PITCH_LENGTH / 3
// Without it, rounding can put a spot that is on an edge on the wrong side of it
const TOLERANCE = 1e-9

export type Strip = 'left' | 'leftHalfSpace' | 'centre' | 'rightHalfSpace' | 'right'

export type Third = 'defensive' | 'middle' | 'final'

export type Zone = { strip: Strip; third: Third }

function findStrip(across: number): Strip {
  const fromCentre = across - PITCH_WIDTH / 2
  if (Math.abs(fromCentre) <= SIX_YARD_BOX_WIDTH / 2 + TOLERANCE) return 'centre'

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
