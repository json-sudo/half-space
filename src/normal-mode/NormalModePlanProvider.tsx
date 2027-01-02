import { type ReactNode, useReducer } from 'react'
import { guard, type Guarded, makeGuardedChange } from '../plan/makeGuardedChange'
import {
  createNormalModeHistory,
  normalModeHistoryReducer,
  type NormalModeHistory,
  type NormalModeHistoryChange,
} from '../plan/normalMode/normalModeHistory'
import { createNormalModePlan } from '../plan/normalMode/normalModePlan'
import { useMoveStore } from '../pitch/useMoveStore'
import { isDesktopWidth } from '../styles/breakpoint'
import { NormalModePlanContext } from './useNormalModePlan'

type Action = NormalModeHistoryChange | { type: 'open'; isOpponentOn: boolean } | { type: 'dismissFailedChange' } | { type: 'startOver' }

function applyAction(opened: Guarded<NormalModeHistory> | null, action: Action): Guarded<NormalModeHistory> | null {
  if (action.type === 'startOver') return null
  if (action.type === 'open') return opened ?? guard(createNormalModeHistory(createNormalModePlan(action)))
  if (!opened) return opened
  if (action.type === 'dismissFailedChange') return { ...opened, failedChange: null }

  return makeGuardedChange(opened, action, normalModeHistoryReducer)
}

export function NormalModePlanProvider({ isNormalModeOpen, children }: { isNormalModeOpen: boolean; children: ReactNode }) {
  const [opened, dispatch] = useReducer(applyAction, null)
  const moveStore = useMoveStore()

  if (isNormalModeOpen && !opened) {
    dispatch({ type: 'open', isOpponentOn: !isDesktopWidth() })
  }

  const contextValue = opened && {
    history: opened.value,
    failedChange: opened.failedChange,
    makeChange: dispatch,
    dismissFailedChange: () => dispatch({ type: 'dismissFailedChange' }),
    startOver: () => dispatch({ type: 'startOver' }),
    ...moveStore,
  }

  return <NormalModePlanContext value={contextValue}>{children}</NormalModePlanContext>
}
