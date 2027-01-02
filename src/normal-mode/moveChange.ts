import { BALL_ID } from '../pitch/Ball'
import type { Move } from '../pitch/moveReducer'
import type { NormalModeChange } from '../plan/normalMode/normalModeChange'
import type { NormalModePlan } from '../plan/normalMode/normalModePlan'
import { normalModePlanReducer } from '../plan/normalMode/normalModePlanReducer'

export function toMoveChange({ id, to }: Move): NormalModeChange {
  return id === BALL_ID ? { type: 'moveBall', coordinates: to } : { type: 'movePlayer', playerId: id, coordinates: to }
}

export function previewMove(plan: NormalModePlan, move: Move | null): NormalModePlan {
  return move ? normalModePlanReducer(plan, toMoveChange(move)) : plan
}
