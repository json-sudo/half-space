import type { NormalModeChange } from './normalModeChange'
import type { NormalModePlan } from './normalModePlan'
import { normalModePlanReducer } from './normalModePlanReducer'

const MAX_UNDO_STEPS = 50

type Step = { plan: NormalModePlan; isClearOrReset: boolean }

export type NormalModeHistory = {
  plan: NormalModePlan
  undoSteps: readonly Step[]
  redoSteps: readonly Step[]
}

export type NormalModeHistoryChange = NormalModeChange | { type: 'undo' } | { type: 'redo' }

export function createNormalModeHistory(plan: NormalModePlan): NormalModeHistory {
  return { plan, undoSteps: [], redoSteps: [] }
}

function undo(history: NormalModeHistory): NormalModeHistory {
  const step = history.undoSteps.at(-1)
  if (!step) return history

  return {
    plan: step.plan,
    undoSteps: history.undoSteps.slice(0, -1),
    redoSteps: [{ ...step, plan: history.plan }, ...history.redoSteps],
  }
}

function redo(history: NormalModeHistory): NormalModeHistory {
  const [step, ...laterSteps] = history.redoSteps
  if (!step) return history

  return {
    plan: step.plan,
    undoSteps: [...history.undoSteps, { ...step, plan: history.plan }],
    redoSteps: laterSteps,
  }
}

function record(history: NormalModeHistory, change: NormalModeChange): NormalModeHistory {
  const plan = normalModePlanReducer(history.plan, change)
  if (plan === history.plan) return history

  const step = { plan: history.plan, isClearOrReset: change.type === 'clear' || change.type === 'reset' }

  return { plan, undoSteps: [...history.undoSteps, step].slice(-MAX_UNDO_STEPS), redoSteps: [] }
}

export function normalModeHistoryReducer(history: NormalModeHistory, change: NormalModeHistoryChange): NormalModeHistory {
  if (change.type === 'undo') return undo(history)
  if (change.type === 'redo') return redo(history)

  return record(history, change)
}

export function removeUnreachableSteps(history: NormalModeHistory): NormalModeHistory {
  const lastUndoBarrier = history.undoSteps.findLastIndex(({ isClearOrReset }) => isClearOrReset)
  const nextRedoBarrier = history.redoSteps.findIndex(({ isClearOrReset }) => isClearOrReset)

  return {
    ...history,
    undoSteps: history.undoSteps.slice(lastUndoBarrier + 1),
    redoSteps: nextRedoBarrier === -1 ? history.redoSteps : history.redoSteps.slice(0, nextRedoBarrier),
  }
}
