import type { CSSProperties } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, toMetres } from '../plan/pitchMeasurements'

export function placeOnDrawing(coordinates: PitchCoordinates): CSSProperties {
  const { across, along } = toMetres(coordinates)

  return { transform: `translate(${across}px, ${PITCH_LENGTH - along}px)` }
}
