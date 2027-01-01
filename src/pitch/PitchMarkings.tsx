import { PENALTY_AREA_WIDTH, PITCH_LENGTH, PITCH_WIDTH, SIX_YARD_BOX_WIDTH } from '../plan/pitchMeasurements'
import styles from './PitchMarkings.module.scss'

export const GRASS_STRIP_AT_SIDES = 2.5
export const GRASS_STRIP_AT_ENDS = 2

const GRASS_CORNER_RADIUS = 1.5
const STRIPE_LENGTH = PITCH_LENGTH / 10
const LIGHT_STRIPE_STARTS = [0, 2, 4, 6, 8].map((stripeIndex) => stripeIndex * STRIPE_LENGTH)

const CENTRE_CIRCLE_RADIUS = 9.15
const PENALTY_AREA_DEPTH = 16.5
const SIX_YARD_BOX_DEPTH = 5.5
const PENALTY_SPOT_DISTANCE = 11
const PENALTY_SPOT_RADIUS = 0.5

const MIDDLE_ACROSS = PITCH_WIDTH / 2
const MIDDLE_ALONG = PITCH_LENGTH / 2
const PENALTY_ARC_HALF_WIDTH = Math.sqrt(CENTRE_CIRCLE_RADIUS ** 2 - (PENALTY_AREA_DEPTH - PENALTY_SPOT_DISTANCE) ** 2)

function Grass() {
  const width = PITCH_WIDTH + 2 * GRASS_STRIP_AT_SIDES

  return (
    <>
      <rect
        data-testid="grass"
        className={styles['grass']}
        x={-GRASS_STRIP_AT_SIDES}
        y={-GRASS_STRIP_AT_ENDS}
        width={width}
        height={PITCH_LENGTH + 2 * GRASS_STRIP_AT_ENDS}
        rx={GRASS_CORNER_RADIUS}
      />
      {LIGHT_STRIPE_STARTS.map((start) => (
        <rect key={start} className={styles['stripe']} x={-GRASS_STRIP_AT_SIDES} y={start} width={width} height={STRIPE_LENGTH} />
      ))}
    </>
  )
}

function PenaltyAreaLines() {
  const arcStart = `${MIDDLE_ACROSS - PENALTY_ARC_HALF_WIDTH} ${PENALTY_AREA_DEPTH}`
  const arcEnd = `${MIDDLE_ACROSS + PENALTY_ARC_HALF_WIDTH} ${PENALTY_AREA_DEPTH}`

  return (
    <>
      <rect x={MIDDLE_ACROSS - PENALTY_AREA_WIDTH / 2} y={0} width={PENALTY_AREA_WIDTH} height={PENALTY_AREA_DEPTH} />
      <rect x={MIDDLE_ACROSS - SIX_YARD_BOX_WIDTH / 2} y={0} width={SIX_YARD_BOX_WIDTH} height={SIX_YARD_BOX_DEPTH} />
      <path d={`M ${arcStart} A ${CENTRE_CIRCLE_RADIUS} ${CENTRE_CIRCLE_RADIUS} 0 0 0 ${arcEnd}`} />
      <circle className={styles['spot']} cx={MIDDLE_ACROSS} cy={PENALTY_SPOT_DISTANCE} r={PENALTY_SPOT_RADIUS} />
    </>
  )
}

export function PitchMarkings() {
  return (
    <>
      <Grass />
      <g className={styles['lines']}>
        <rect data-testid="touchlines" width={PITCH_WIDTH} height={PITCH_LENGTH} />
        <line x1={0} y1={MIDDLE_ALONG} x2={PITCH_WIDTH} y2={MIDDLE_ALONG} />
        <circle cx={MIDDLE_ACROSS} cy={MIDDLE_ALONG} r={CENTRE_CIRCLE_RADIUS} />
        <PenaltyAreaLines />
        <g transform={`rotate(180 ${MIDDLE_ACROSS} ${MIDDLE_ALONG})`}>
          <PenaltyAreaLines />
        </g>
      </g>
    </>
  )
}
