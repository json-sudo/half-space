import { keepIfUnchanged } from '../keepIfUnchanged'
import { chooseFormation, clearPlan, resetPlan } from './formationChanges'
import type { NormalModeChange } from './normalModeChange'
import type { NormalModePlan } from './normalModePlan'
import { moveBall, movePlayer, namePlayer, takePlayerOff } from './playerChanges'
import { setGoalkeepers, setNumberOfSubs, setOpponent, setSubGoalkeeper } from './settingChanges'
import { switchAttackingTeam } from './switchAttackingTeam'

function applyChange(plan: NormalModePlan, change: NormalModeChange): NormalModePlan {
  switch (change.type) {
    case 'movePlayer':
      return movePlayer(plan, change)
    case 'takePlayerOff':
      return takePlayerOff(plan, change)
    case 'moveBall':
      return moveBall(plan, change)
    case 'namePlayer':
      return namePlayer(plan, change)
    case 'chooseFormation':
      return chooseFormation(plan, change)
    case 'switchAttackingTeam':
      return switchAttackingTeam(plan)
    case 'setGoalkeepers':
      return setGoalkeepers(plan, change)
    case 'setNumberOfSubs':
      return setNumberOfSubs(plan, change)
    case 'setSubGoalkeeper':
      return setSubGoalkeeper(plan, change)
    case 'setOpponent':
      return setOpponent(plan, change)
    case 'clear':
      return clearPlan(plan)
    case 'reset':
      return resetPlan(plan)
    default: {
      const unhandled: never = change
      throw new RangeError(`Unknown Normal mode change ${JSON.stringify(unhandled)}`)
    }
  }
}

export function normalModePlanReducer(plan: NormalModePlan, change: NormalModeChange): NormalModePlan {
  return keepIfUnchanged(plan, applyChange(plan, change))
}
