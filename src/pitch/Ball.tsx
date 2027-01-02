import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { Zone } from '../plan/zones'
import styles from './Ball.module.scss'
import { describeBall } from './describePlayer'
import { placeOnDrawing } from './placeOnDrawing'
import { Ring } from './Ring'
import { toPitchButton } from './selectable'
import { BALL_SHARE_OF_PITCH_WIDTH, PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'
import transitionStyles from './transition.module.scss'

export const BALL_ID = 'ball'

const SCALE = (BALL_SHARE_OF_PITCH_WIDTH * PITCH_WIDTH) / SHAPE_SIZE
// The ball's rings are drawn at the scale of a player, so that they are as thick as a player's
const RING_SCALE = (PLAYER_SHARE_OF_PITCH_WIDTH.desktop * PITCH_WIDTH) / SHAPE_SIZE
const RADIUS_AT_RING_SCALE = (SHAPE_SIZE / 2) * (BALL_SHARE_OF_PITCH_WIDTH / PLAYER_SHARE_OF_PITCH_WIDTH.desktop)
const OUTLINE_WIDTH = 11.5
const CENTRE_PATCH = 'M0-25 23-7 15 20H-15L-23-7Z'

export function BallShape() {
  return (
    <>
      <circle className={styles['ball']} r={(SHAPE_SIZE - OUTLINE_WIDTH) / 2} strokeWidth={OUTLINE_WIDTH} />
      <path className={styles['patch']} d={CENTRE_PATCH} />
    </>
  )
}

type Props = {
  coordinates: PitchCoordinates
  zone: Zone
  isSelected: boolean
  isTabStop: boolean
}

export function Ball({ coordinates, zone, isSelected, isTabStop }: Props) {
  return (
    <g
      {...toPitchButton({ id: BALL_ID, description: describeBall(zone), isSelected, isTabStop })}
      data-testid="ball"
      className={transitionStyles['transition']}
      style={placeOnDrawing(coordinates)}
    >
      <g transform={`scale(${SCALE})`}>
        <BallShape />
      </g>
      <g transform={`scale(${RING_SCALE})`}>
        {isSelected && <Ring kind="selected" shapeRadius={RADIUS_AT_RING_SCALE} />}
        <Ring kind="focus" shapeRadius={RADIUS_AT_RING_SCALE} isAroundAnotherRing={isSelected} />
      </g>
    </g>
  )
}
