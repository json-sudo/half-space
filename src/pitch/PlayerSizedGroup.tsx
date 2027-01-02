import type { ComponentProps, CSSProperties } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { Presence } from './followPlayers'
import { placeOnDrawing } from './placeOnDrawing'
import styles from './PlayerSizedGroup.module.scss'
import { PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'
import transitionStyles from './transition.module.scss'

const SCALES: CSSProperties & Record<`--${string}`, number> = {
  '--mobile-player-scale': (PLAYER_SHARE_OF_PITCH_WIDTH.mobile * PITCH_WIDTH) / SHAPE_SIZE,
  '--desktop-player-scale': (PLAYER_SHARE_OF_PITCH_WIDTH.desktop * PITCH_WIDTH) / SHAPE_SIZE,
}

type PlayerSizedGroupProps = ComponentProps<'g'> & { coordinates: PitchCoordinates; presence: Presence; isMoving: boolean }

export function PlayerSizedGroup({ coordinates, presence, isMoving, children, ...attributes }: PlayerSizedGroupProps) {
  return (
    <g
      {...attributes}
      className={transitionStyles['transition']}
      data-presence={presence === 'staying' ? undefined : presence}
      data-moving={isMoving || undefined}
      style={placeOnDrawing(coordinates)}
    >
      <g className={styles['playerSized']} style={SCALES}>
        {children}
      </g>
    </g>
  )
}
