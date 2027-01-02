import { createContext, useContext } from 'react'
import type { MoveStore } from '../pitch/useMoveStore'
import type { FailedChange } from '../plan/makeGuardedChange'
import type { NormalModeHistory, NormalModeHistoryChange } from '../plan/normalMode/normalModeHistory'

type NormalModePlanContextValue = MoveStore & {
  history: NormalModeHistory
  failedChange: FailedChange | null
  makeChange: (change: NormalModeHistoryChange) => void
  dismissFailedChange: () => void
  startOver: () => void
}

export const NormalModePlanContext = createContext<NormalModePlanContextValue | null>(null)

export function useNormalModePlan(): NormalModePlanContextValue {
  const value = useContext(NormalModePlanContext)
  if (!value) {
    throw new Error('useNormalModePlan needs a NormalModePlanProvider that has opened Normal mode')
  }

  return value
}
