import { keepIfUnchanged } from '../keepIfUnchanged'
import type { FmModeChange } from './fmModeChange'
import { chooseFormation, resetPlan } from './fmModeFormationChanges'
import type { FmModePlan } from './fmModePlan'
import { chooseRole, movePlayer, namePlayer, setMyTeamPhase, setOpponent } from './fmModePlayerChanges'

function applyChange(plan: FmModePlan, change: FmModeChange): FmModePlan {
  switch (change.type) {
    case 'chooseFormation':
      return chooseFormation(plan, change)
    case 'setMyTeamPhase':
      return setMyTeamPhase(plan, change)
    case 'movePlayer':
      return movePlayer(plan, change)
    case 'chooseRole':
      return chooseRole(plan, change)
    case 'namePlayer':
      return namePlayer(plan, change)
    case 'setOpponent':
      return setOpponent(plan, change)
    case 'reset':
      return resetPlan(plan)
    default: {
      const unhandled: never = change
      throw new RangeError(`Unknown FM mode change ${JSON.stringify(unhandled)}`)
    }
  }
}

export function fmModePlanReducer(plan: FmModePlan, change: FmModeChange): FmModePlan {
  return keepIfUnchanged(plan, applyChange(plan, change))
}
