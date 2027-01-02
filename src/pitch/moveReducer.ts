import type { PitchCoordinates } from '../formations/startingCoordinates'
import { type PitchMetres, stopAtPitchLines } from '../plan/pitchMeasurements'
import { BALL_ID } from './Ball'

export type MoveWay = 'drag' | 'keyboard' | 'moveButton'

export type Move = { id: string; way: MoveWay; from: PitchCoordinates; to: PitchCoordinates }

export type PitchMoves = {
  start: (id: string, way: MoveWay) => void
  moveTo: (coordinates: PitchCoordinates) => void
  moveBy: (metres: PitchMetres) => void
  finish: () => void
  cancel: () => void
}

export type MoveState = { move: Move | null; lastMovedId: string | null }

export type MoveAction =
  | { type: 'start'; id: string; way: MoveWay; from: PitchCoordinates }
  | { type: 'moveTo'; coordinates: PitchCoordinates }
  | { type: 'finish' }
  | { type: 'cancel' }
  | { type: 'select'; id: string | null }

export const NOTHING_MOVING: MoveState = { move: null, lastMovedId: null }

function isPlayerId(id: string | null): id is string {
  return id !== null && id !== BALL_ID
}

export function moveReducer(state: MoveState, action: MoveAction): MoveState {
  const { move, lastMovedId } = state
  switch (action.type) {
    case 'start':
      return move ? state : { ...state, move: { id: action.id, way: action.way, from: action.from, to: action.from } }
    case 'moveTo':
      return move ? { ...state, move: { ...move, to: stopAtPitchLines(action.coordinates) } } : state
    case 'finish':
      return move ? { move: null, lastMovedId: isPlayerId(move.id) ? move.id : lastMovedId } : state
    case 'cancel':
      return move ? { ...state, move: null } : state
    case 'select':
      return isPlayerId(action.id) && lastMovedId !== null && action.id !== lastMovedId ? { ...state, lastMovedId: null } : state
    default: {
      const unhandled: never = action
      throw new RangeError(`Unknown move action ${JSON.stringify(unhandled)}`)
    }
  }
}
