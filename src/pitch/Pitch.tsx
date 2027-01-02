import { type CSSProperties, type MouseEvent, type Ref, useId, useImperativeHandle } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH } from '../plan/pitchMeasurements'
import type { TeamId } from '../plan/teamId'
import type { Zone } from '../plan/zones'
import { Ball, BALL_ID } from './Ball'
import { describePitch } from './describePlayer'
import { HeldShadow } from './HeldShadow'
import type { Move, PitchMoves } from './moveReducer'
import styles from './Pitch.module.scss'
import { GRASS_STRIP_AT_ENDS, GRASS_STRIP_AT_SIDES, PitchMarkings } from './PitchMarkings'
import { Player, type PitchPlayer } from './Player'
import { PlayerNames } from './PlayerNames'
import { RaisedCopy } from './RaisedCopy'
import { toPitchCoordinates } from './readDrawing'
import { TRANSITION_MILLISECONDS } from './transition'
import { type Click, useDrag } from './useDrag'
import { useDrawnPlayers } from './useDrawnPlayers'
import { useKeyboardMove } from './useKeyboardMove'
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
  onEscapeMoveButton?: () => void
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
  onEscapeMoveButton = () => undefined,
  ref,
}: Props) {
  const { drawnPlayers, forget } = useDrawnPlayers(players)
  const movingId = move?.id ?? null
  const heldId = move && move.way !== 'drag' ? move.id : null
  const stops = listStops(visitingOrder, players, ball)
  const nameIdPrefix = useId()
  const getNameTextId = (playerId: string) => `${nameIdPrefix}${playerId}`
  const shadowId = `${nameIdPrefix}held-shadow`
  const visiting = useVisiting(stops, { onOpen, onVisit })
  const { pitchRef, tabStopId, keyboardReachedId, findPlayer, focusPlayer, focusTabStop } = visiting
  const raisedId = findFirstOnPitch(players, [movingId, keyboardReachedId, lastMovedId, selectedId])
  const raisedWithRingId = raisedId === keyboardReachedId ? raisedId : null
  useImperativeHandle(ref, () => ({ findPlayer, focusPlayer, focusTabStop }))
  const keyboardMove = useKeyboardMove({ move, moves })

  const drag = useDrag({
    drawingRef: pitchRef,
    moves,
    move,
    onEscapeMoveButton,
    onPickUp: focusPlayer,
    onDrop: (id) => {
      const dropped = id === selectedId ? findPlayer(id) : null
      if (dropped) onVisit(dropped)
    },
    readVisibleBottom,
  })

  function findSpot({ id, at }: Click): PitchCoordinates | null {
    if (at) return pitchRef.current && toPitchCoordinates(pitchRef.current, at)
    if (id === BALL_ID) return ball?.coordinates ?? null

    return players.find((player) => player.id === id)?.coordinates ?? null
  }

  function placeAt(click: Click) {
    if (click.id === null && !click.isOnSurface) return
    const spot = findSpot(click)
    if (spot) moves?.moveTo(spot)
  }

  function selectOrDeselect(event: MouseEvent) {
    const click = drag.readClick(event)
    if (!click) return
    if (move?.way === 'moveButton') {
      placeAt(click)
      return
    }
    if (move?.way === 'keyboard') moves?.cancel()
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
        onFocus={visiting.visit}
        onBlur={(event) => {
          visiting.leave()
          keyboardMove.handleBlur(event)
        }}
        onKeyDown={(event) => {
          visiting.reachByKeyboard(event)
          if (!keyboardMove.handleKeyDown(event)) visiting.moveOrOpen(event)
        }}
        data-dragging={drag.isDragging || undefined}
        data-placing={move?.way === 'moveButton' || undefined}
        data-within-reach={drag.isWithinReach || undefined}
        {...drag.handlers}
      >
        <defs>
          <HeldShadow id={shadowId} />
        </defs>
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
            hasRingInCopy={player.id === raisedWithRingId}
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
              isHeld={player.id === heldId}
              isKeyboardReached={player.id === raisedWithRingId}
              nameTextId={getNameTextId(player.id)}
              shadowId={shadowId}
            />
          ))}
        </g>
        {ball && (
          <Ball
            {...ball}
            isSelected={selectedId === BALL_ID}
            isTabStop={tabStopId === BALL_ID}
            isMoving={movingId === BALL_ID}
            isHeld={heldId === BALL_ID}
            shadowId={shadowId}
          />
        )}
      </svg>
    </div>
  )
}
