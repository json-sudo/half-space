import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { Zone } from '../plan/zones'
import styles from './Ball.module.scss'
import { describeBall } from './describePlayer'
import { placeOnDrawing } from './placeOnDrawing'
import { FocusRing } from './FocusRing'
import { HeldArrows } from './HeldArrows'
import { toPitchButton } from './selectable'
import { BALL_SHARE_OF_PITCH_WIDTH, PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'
import transitionStyles from './transition.module.scss'

export const BALL_ID = 'ball'

const SCALE = (BALL_SHARE_OF_PITCH_WIDTH * PITCH_WIDTH) / SHAPE_SIZE
// The ball's ring is drawn at the scale of a player, so that it is as thick as a player's
const RING_SCALE = (PLAYER_SHARE_OF_PITCH_WIDTH.desktop * PITCH_WIDTH) / SHAPE_SIZE
const RADIUS_AT_RING_SCALE = (SHAPE_SIZE / 2) * (BALL_SHARE_OF_PITCH_WIDTH / PLAYER_SHARE_OF_PITCH_WIDTH.desktop)
const OUTLINE_WIDTH = 11.5
// A dark line round the yellow makes it stand out on the grass
const SELECTED_LINE = { r: 52, strokeWidth: 4.5 }
const CENTRE_PATCH = 'M0-25 23-7 15 20H-15L-23-7Z'

export function BallShape({ isSelected = false }: { isSelected?: boolean }) {
  return (
    <>
      <circle
        className={styles['ball']}
        r={(SHAPE_SIZE - OUTLINE_WIDTH) / 2}
        strokeWidth={OUTLINE_WIDTH}
        data-rim={isSelected ? 'selected' : undefined}
        data-outline
      />
      {isSelected && <circle className={styles['selectedLine']} {...SELECTED_LINE} />}
      <path className={styles['patch']} d={CENTRE_PATCH} />
    </>
  )
}

type Props = {
  coordinates: PitchCoordinates
  zone: Zone
  isSelected: boolean
  isTabStop: boolean
  isMoving: boolean
  isHeld: boolean
  shadowId: string
}

export function Ball({ coordinates, zone, isSelected, isTabStop, isMoving, isHeld, shadowId }: Props) {
  return (
    <g
      {...toPitchButton({ id: BALL_ID, description: describeBall(zone), isSelected, isTabStop })}
      data-testid="ball"
      data-moving={isMoving || undefined}
      className={transitionStyles['transition']}
      style={placeOnDrawing(coordinates)}
    >
      <g transform={`scale(${SCALE})`} filter={isHeld ? `url(#${shadowId})` : undefined} data-held-shadow={isHeld || undefined}>
        <BallShape isSelected={isSelected} />
      </g>
      <g transform={`scale(${RING_SCALE})`}>
        <FocusRing shapeRadius={RADIUS_AT_RING_SCALE} />
        {isHeld && <HeldArrows shapeRadius={RADIUS_AT_RING_SCALE} />}
      </g>
    </g>
  )
}
