import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { TeamId } from '../teamId'
import type { NumberOfSubs } from './normalModePlan'

export type NormalModeChange =
  | { type: 'movePlayer'; playerId: string; coordinates: PitchCoordinates }
  | { type: 'takePlayerOff'; playerId: string }
  | { type: 'moveBall'; coordinates: PitchCoordinates }
  | { type: 'namePlayer'; playerId: string; typedName: string }
  | { type: 'chooseFormation'; teamId: TeamId; formationId: string }
  | { type: 'switchAttackingTeam' }
  | { type: 'setGoalkeepers'; hasGoalkeepers: boolean }
  | { type: 'setNumberOfSubs'; numberOfSubs: NumberOfSubs }
  | { type: 'setSubGoalkeeper'; hasSubGoalkeeper: boolean }
  | { type: 'setOpponent'; isOpponentOn: boolean }
  | { type: 'clear' }
  | { type: 'reset' }
