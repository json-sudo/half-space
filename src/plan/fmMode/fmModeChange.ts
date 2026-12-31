import type { PlayerPosition } from '../../formations/playerPositions'
import type { Phase } from '../../formations/schemas'
import type { TeamId } from '../teamId'

export type FmModeChange =
  | { type: 'chooseFormation'; teamId: TeamId; formationId: string }
  | { type: 'setMyTeamPhase'; myTeamPhase: Phase }
  | { type: 'movePlayer'; playerId: string; position: PlayerPosition }
  | { type: 'chooseRole'; playerId: string; roleId: string }
  | { type: 'namePlayer'; playerId: string; typedName: string }
  | { type: 'setOpponent'; isOpponentOn: boolean }
  | { type: 'reset' }
