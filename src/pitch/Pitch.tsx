import { type CSSProperties, type MouseEvent, type Ref, useId, useImperativeHandle } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { TeamId } from '../plan/teamId'
import type { Zone } from '../plan/zones'
import { Ball, BALL_ID } from './Ball'
import { describePitch } from './describePlayer'
import type { Move } from './moveReducer'
import styles from './Pitch.module.scss'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES, PitchMarkings } from './PitchMarkings'
import { Player, type PitchPlayer } from './Player'
import { PlayerNames } from './PlayerNames'
import { RaisedCopy } from './RaisedCopy'
import { TRANSITION_MILLISECONDS } from './transition'
import { type PitchMoves, useDrag } from './useDrag'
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
  move: Move | null
  lastMovedId: string | null
  moves?: PitchMoves | undefined
  readVisibleBottom?: (() => number) | undefined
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

function findFirstOnPitch(players: readonly PitchPlayer[], ids: readonly (string | null)[]): string | null {
  return ids.find((id) => players.some((player) => player.id === id)) ?? null
}

function readWindowBottom(): number {
  return window.innerHeight
}

export function Pitch({
  players,
  ball,
  attackingTeam,
  visitingOrder,
  selectedId,
  move,
  lastMovedId,
  moves,
  readVisibleBottom = readWindowBottom,
  onSelect,
  onOpen,
  onVisit,
  ref,
}: Props) {
  const { drawnPlayers, forget } = useDrawnPlayers(players)
  const movingId = move?.id ?? null
  const raisedId = findFirstOnPitch(players, [movingId, lastMovedId, selectedId])
  const stops = listStops(visitingOrder, players, ball)
  const nameIdPrefix = useId()
  const getNameTextId = (playerId: string) => `${nameIdPrefix}${playerId}`
  const { pitchRef, tabStopId, findPlayer, focusPlayer, focusTabStop, visit, moveOrOpen } = useVisiting(stops, { onOpen, onVisit })
  useImperativeHandle(ref, () => ({ findPlayer, focusPlayer, focusTabStop }))

  const drag = useDrag({
    drawingRef: pitchRef,
    moves,
    isMoveUnderWay: move !== null,
    onPickUp: focusPlayer,
    onDrop: (id) => {
      const dropped = id === selectedId ? findPlayer(id) : null
      if (dropped) onVisit(dropped)
    },
    readVisibleBottom,
  })

  function selectOrDeselect(event: MouseEvent) {
    const click = drag.readClick(event)
    if (!click) return
    if (click.id !== null) {
      focusPlayer(click.id)
      onSelect(click.id)
    } else if (click.isOnSurface) {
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
        data-dragging={drag.isDragging || undefined}
        data-within-reach={drag.isWithinReach || undefined}
        {...drag.handlers}
      >
        <g data-pitch-surface="">
          <PitchMarkings />
        </g>
        <PlayerNames players={drawnPlayers} visitingOrder={stops} ball={ball?.coordinates ?? null} move={move} getTextId={getNameTextId} />
        {drawnPlayers.map((player) => (
          <Player
            key={player.id}
            player={player}
            isSelected={player.id === selectedId}
            isRaised={player.id === raisedId}
            isMoving={player.id === movingId}
            isTabStop={player.id === tabStopId}
            forget={forget}
            nameTextId={getNameTextId(player.id)}
          />
        ))}
        <g aria-hidden="true">
          {drawnPlayers.map((player) => (
            <RaisedCopy
              key={player.id}
              player={player}
              isRaised={player.id === raisedId}
              isSelected={player.id === selectedId}
              isMoving={player.id === movingId}
            />
          ))}
        </g>
        {ball && <Ball {...ball} isSelected={selectedId === BALL_ID} isTabStop={tabStopId === BALL_ID} isMoving={movingId === BALL_ID} />}
      </svg>
    </div>
  )
}
