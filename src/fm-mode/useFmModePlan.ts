import { createContext, useContext } from 'react'
import type { FmModeChange } from '../plan/fmMode/fmModeChange'
import type { FmModePlan } from '../plan/fmMode/fmModePlan'
import type { FailedChange } from '../plan/makeGuardedChange'

type FmModePlanContextValue = {
  plan: FmModePlan
  failedChange: FailedChange | null
  makeChange: (change: FmModeChange) => void
  dismissFailedChange: () => void
  startOver: () => void
}

export const FmModePlanContext = createContext<FmModePlanContextValue | null>(null)

export function useFmModePlan(): FmModePlanContextValue {
  const value = useContext(FmModePlanContext)
  if (!value) {
    throw new Error('useFmModePlan needs a FmModePlanProvider')
  }

  return value
}
