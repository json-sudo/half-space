import { useCallback, useRef, useState } from 'react'
import { type Move, type MoveAction, moveReducer, type MoveState, NOTHING_MOVING } from './moveReducer'

export type MoveStore = {
  moveState: MoveState
  readMove: () => Move | null
  applyMoveAction: (action: MoveAction) => void
}

export function useMoveStore(): MoveStore {
  const [moveState, setMoveState] = useState(NOTHING_MOVING)
  const stateAheadOfRender = useRef(moveState)

  const applyMoveAction = useCallback((action: MoveAction) => {
    stateAheadOfRender.current = moveReducer(stateAheadOfRender.current, action)
    setMoveState(stateAheadOfRender.current)
  }, [])
  const readMove = useCallback(() => stateAheadOfRender.current.move, [])

  return { moveState, readMove, applyMoveAction }
}
