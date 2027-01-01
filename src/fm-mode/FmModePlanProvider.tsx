import { type ReactNode, useReducer } from 'react'
import type { FmModeChange } from '../plan/fmMode/fmModeChange'
import { createFmModePlan, type FmModePlan } from '../plan/fmMode/fmModePlan'
import { fmModePlanReducer } from '../plan/fmMode/fmModePlanReducer'
import { guard, type Guarded, makeGuardedChange } from '../plan/makeGuardedChange'
import { FmModePlanContext } from './useFmModePlan'

type Action = FmModeChange | { type: 'dismissFailedChange' } | { type: 'startOver' }

function createGuardedPlan(): Guarded<FmModePlan> {
  return guard(createFmModePlan())
}

function applyAction(guarded: Guarded<FmModePlan>, action: Action): Guarded<FmModePlan> {
  if (action.type === 'startOver') return createGuardedPlan()
  if (action.type === 'dismissFailedChange') return { ...guarded, failedChange: null }

  return makeGuardedChange(guarded, action, fmModePlanReducer)
}

export function FmModePlanProvider({ children }: { children: ReactNode }) {
  const [guarded, dispatch] = useReducer(applyAction, undefined, createGuardedPlan)

  const contextValue = {
    plan: guarded.value,
    failedChange: guarded.failedChange,
    makeChange: dispatch,
    dismissFailedChange: () => dispatch({ type: 'dismissFailedChange' }),
    startOver: () => dispatch({ type: 'startOver' }),
  }

  return <FmModePlanContext value={contextValue}>{children}</FmModePlanContext>
}
