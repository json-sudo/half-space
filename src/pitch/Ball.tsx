import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH } from '../plan/pitchMeasurements'
import styles from './Ball.module.scss'
import { placeOnDrawing } from './placeOnDrawing'
import { BALL_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'
import transitionStyles from './transition.module.scss'

const SCALE = (BALL_SHARE_OF_PITCH_WIDTH * PITCH_WIDTH) / SHAPE_SIZE
const OUTLINE_WIDTH = 11.5
const CENTRE_PATCH = 'M0-25 23-7 15 20H-15L-23-7Z'

export function Ball({ coordinates }: { coordinates: PitchCoordinates }) {
  return (
    <g data-testid="ball" className={transitionStyles['transition']} style={placeOnDrawing(coordinates)}>
      <g transform={`scale(${SCALE})`}>
        <circle className={styles['ball']} r={(SHAPE_SIZE - OUTLINE_WIDTH) / 2} strokeWidth={OUTLINE_WIDTH} />
        <path className={styles['patch']} d={CENTRE_PATCH} />
      </g>
    </g>
  )
}
