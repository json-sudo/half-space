import { useCallback } from 'react'
import { useAnnounce } from '../announcements/useAnnounce'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { BALL_ID } from '../pitch/Ball'
import { describeDrop, describePickUp, describeZone, MOVE_CANCELLED } from '../pitch/describePlayer'
import type { PitchPlayer } from '../pitch/Player'
import type { MoveWay } from '../pitch/moveReducer'
import type { NormalModePlan } from '../plan/normalMode/normalModePlan'
import { findZoneInPlan } from '../plan/normalMode/normalModePlanQueries'
import { moveByMetres, type PitchMetres } from '../plan/pitchMeasurements'
import { listPitchPlayers } from './listPitchPlayers'
import { toMoveChange } from './moveChange'
import { useNormalModePlan } from './useNormalModePlan'

function findOnPitch(plan: NormalModePlan, id: string): PitchPlayer | typeof BALL_ID {
  if (id === BALL_ID) return BALL_ID
  const player = listPitchPlayers(plan).find((candidate) => candidate.id === id)
  if (!player) {
    throw new RangeError(`No player on the pitch with the id ${id}`)
  }

  return player
}

export function useNormalModeMove() {
  const { history, makeChange, moveState, readMove, applyMoveAction } = useNormalModePlan()
  const { plan } = history
  const announce = useAnnounce()

  function start(id: string, way: MoveWay): void {
    if (readMove()) return
    const moved = findOnPitch(plan, id)
    applyMoveAction({ type: 'start', id, way, from: moved === BALL_ID ? plan.ball : moved.coordinates })
    announce(describePickUp(moved))
  }

  function moveTo(coordinates: PitchCoordinates): void {
    const before = readMove()
    applyMoveAction({ type: 'moveTo', coordinates })
    const after = readMove()
    if (!before || !after) return

    const zone = describeZone(findZoneInPlan(plan, after.to))
    if (zone !== describeZone(findZoneInPlan(plan, before.to))) announce(zone)
  }

  function moveBy(metres: PitchMetres): void {
    const move = readMove()
    if (move) moveTo(moveByMetres(move.to, metres))
  }

  function finish(): void {
    const move = readMove()
    if (!move) return
    const moved = findOnPitch(plan, move.id)
    applyMoveAction({ type: 'finish' })
    makeChange(toMoveChange(move))
    announce(describeDrop(moved, findZoneInPlan(plan, move.to)))
  }

  const cancel = useCallback(() => {
    if (!readMove()) return
    applyMoveAction({ type: 'cancel' })
    announce(MOVE_CANCELLED)
  }, [readMove, applyMoveAction, announce])

  return { move: moveState.move, start, moveTo, moveBy, finish, cancel }
}
