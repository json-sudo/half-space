import type { CSSProperties } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from '../plan/pitchMeasurements'
import { Ball } from './Ball'
import styles from './Pitch.module.scss'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES, PitchMarkings } from './PitchMarkings'
import { Player, type PitchPlayer } from './Player'
import { PlayerName } from './PlayerName'
import { TRANSITION_MILLISECONDS } from './transition'
import { useDrawnPlayers } from './useDrawnPlayers'

const VIEW_BOX = [-GRASS_STRIP_AT_SIDES, -GRASS_STRIP_AT_ENDS, PITCH_WIDTH + 2 * GRASS_STRIP_AT_SIDES, PITCH_LENGTH + 2 * GRASS_STRIP_AT_ENDS].join(
  ' ',
)

const TRANSITION_STYLE: CSSProperties & Record<`--${string}`, string> = { '--transition-duration': `${TRANSITION_MILLISECONDS}ms` }

export function Pitch({ players, ball }: { players: readonly PitchPlayer[]; ball: PitchCoordinates | null }) {
  const { drawnPlayers, forget } = useDrawnPlayers(players)

  return (
    <div className={styles['frame']}>
      <svg className={styles['pitch']} style={TRANSITION_STYLE} viewBox={VIEW_BOX} role="group" aria-label="Pitch">
        <PitchMarkings />
        {drawnPlayers.map((player) => (
          <Player key={player.id} player={player} forget={forget} />
        ))}
        {drawnPlayers.map((player) => player.name && <PlayerName key={player.id} player={player} name={player.name} />)}
        {ball && <Ball coordinates={ball} />}
      </svg>
    </div>
  )
}
