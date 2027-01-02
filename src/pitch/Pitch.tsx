import { type CSSProperties, type MouseEvent, type Ref, useImperativeHandle } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { TeamId } from '../plan/teamId'
import type { Zone } from '../plan/zones'
import { Ball, BALL_ID } from './Ball'
import { describePitch } from './describePlayer'
import styles from './Pitch.module.scss'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES, PitchMarkings } from './PitchMarkings'
import { Player, type PitchPlayer } from './Player'
import { PlayerName } from './PlayerName'
import { RaisedCopy } from './RaisedCopy'
import { findSelectableId } from './selectable'
import { TRANSITION_MILLISECONDS } from './transition'
import { useDrawnPlayers } from './useDrawnPlayers'
import { useVisiting } from './useVisiting'

const VIEW_BOX = [-GRASS_STRIP_AT_SIDES, -GRASS_STRIP_AT_ENDS, PITCH_WIDTH + 2 * GRASS_STRIP_AT_SIDES, PITCH_LENGTH + 2 * GRASS_STRIP_AT_ENDS].join(
  ' ',
)

const TRANSITION_STYLE: CSSProperties & Record<`--${string}`, string> = { '--transition-duration': `${TRANSITION_MILLISECONDS}ms` }

export type PitchBall = { coordinates: PitchCoordinates; zone: Zone }

export type PitchHandle = {
  findPlayer: (playerId: string) => Element | null
  focusPlayer: (playerId: string) => void
  focusTabStop: () => void
}

type Props = {
  players: readonly PitchPlayer[]
  ball: PitchBall | null
  attackingTeam: TeamId
  visitingOrder: readonly string[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onOpen: (id: string) => void
  onVisit: (player: Element) => void
  ref?: Ref<PitchHandle>
}

function listStops(visitingOrder: readonly string[], players: readonly PitchPlayer[], ball: PitchBall | null): string[] {
  const playerIds = new Set(players.map(({ id }) => id))
  const playerStops = visitingOrder.filter((id) => playerIds.has(id))

  return ball ? [...playerStops, BALL_ID] : playerStops
}

export function Pitch({ players, ball, attackingTeam, visitingOrder, selectedId, onSelect, onOpen, onVisit, ref }: Props) {
  const { drawnPlayers, forget } = useDrawnPlayers(players)
  const stops = listStops(visitingOrder, players, ball)
  const { pitchRef, tabStopId, findPlayer, focusPlayer, focusTabStop, visit, moveOrOpen } = useVisiting(stops, { onOpen, onVisit })
  useImperativeHandle(ref, () => ({ findPlayer, focusPlayer, focusTabStop }))

  function selectOrDeselect({ target }: MouseEvent) {
    const id = findSelectableId(target)
    if (id !== null) {
      focusPlayer(id)
      onSelect(id)
    } else if (target instanceof Element && target.closest('[data-pitch-surface]')) {
      onSelect(null)
    }
  }

  return (
    <div className={styles['frame']}>
      <svg
        ref={pitchRef}
        className={styles['pitch']}
        style={TRANSITION_STYLE}
        viewBox={VIEW_BOX}
        role="group"
        aria-label={describePitch(attackingTeam)}
        onClick={selectOrDeselect}
        onFocus={visit}
        onKeyDown={moveOrOpen}
      >
        <g data-pitch-surface="">
          <PitchMarkings />
        </g>
        {drawnPlayers.map((player) => player.name && <PlayerName key={player.id} player={player} name={player.name} />)}
        {drawnPlayers.map((player) => (
          <Player key={player.id} player={player} isSelected={player.id === selectedId} isTabStop={player.id === tabStopId} forget={forget} />
        ))}
        <g aria-hidden="true">
          {drawnPlayers.map((player) => (
            <RaisedCopy key={player.id} player={player} isRaised={player.id === selectedId} />
          ))}
        </g>
        {ball && <Ball {...ball} isSelected={selectedId === BALL_ID} isTabStop={tabStopId === BALL_ID} />}
      </svg>
    </div>
  )
}
