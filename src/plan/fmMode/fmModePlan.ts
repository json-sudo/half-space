import { getFormationPositions, type PlayerPosition } from '../../formations/playerPositions'
import type { Phase } from '../../formations/schemas'
import type { TeamId } from '../teamId'

type ChosenRoleIds = Record<Phase, string | null>

export type FmModePlayer = {
  id: string
  name: string | null
  position: PlayerPosition
  chosenRoleIds: ChosenRoleIds
  lastSwap: { otherPlayerId: string; chosenRoleIdsBefore: ChosenRoleIds } | null
}

export type FmModeTeam = {
  formationId: string
  players: readonly FmModePlayer[]
}

export type FmModePlan = {
  myTeamPhase: Phase
  isOpponentOn: boolean
  myTeam: FmModeTeam
  opponent: FmModeTeam
}

const ID_STARTS: Record<TeamId, string> = { myTeam: 'my-team', opponent: 'opponent' }

export function createTeam(teamId: TeamId, formationId: string): FmModeTeam {
  const idStart = ID_STARTS[teamId]
  const players = getFormationPositions(formationId, { hasGoalkeeper: true }).map((position, playerIndex) => ({
    id: position.position === 'GK' ? `${idStart}-goalkeeper` : `${idStart}-starter-${playerIndex}`,
    name: null,
    position,
    chosenRoleIds: { inPossession: null, outOfPossession: null },
    lastSwap: null,
  }))

  return { formationId, players }
}

export function createFmModePlan(): FmModePlan {
  return {
    myTeamPhase: 'inPossession',
    isOpponentOn: false,
    myTeam: createTeam('myTeam', '4-3-3'),
    opponent: createTeam('opponent', '4-2-3-1'),
  }
}

export function listTeamPositions({ players }: FmModeTeam): PlayerPosition[] {
  return players.map(({ position }) => position)
}

export function getTeamPhase({ myTeamPhase }: FmModePlan, teamId: TeamId): Phase {
  if (teamId === 'myTeam') return myTeamPhase

  return myTeamPhase === 'inPossession' ? 'outOfPossession' : 'inPossession'
}
