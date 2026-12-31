import type { PlayerPosition } from '../../formations/playerPositions'
import type { PitchCoordinates } from '../../formations/startingCoordinates'
import type { TeamId } from '../teamId'

export const CENTRE_SPOT: PitchCoordinates = { x: 50, y: 50 }

const NUM_OF_STARTERS = 10
// My team always holds this many, so that hidden subs keep their names and coordinates
const MOST_SUBS = 15

export type NumberOfSubs = 0 | 9 | 12 | 15

export type NormalModePlayer = {
  id: string
  name: string | null
  coordinates: PitchCoordinates | null
  position: PlayerPosition | null
  isMovedByUser: boolean
}

export type NormalModeTeam = {
  formationId: string | null
  goalkeeper: NormalModePlayer
  starters: readonly NormalModePlayer[]
  subs: readonly NormalModePlayer[]
}

export type NormalModePlan = {
  hasGoalkeepers: boolean
  numberOfSubs: NumberOfSubs
  hasSubGoalkeeper: boolean
  isOpponentOn: boolean
  attackingTeam: TeamId
  ball: PitchCoordinates
  myTeam: NormalModeTeam
  opponent: NormalModeTeam
}

function createBenchPlayer(id: string): NormalModePlayer {
  return { id, name: null, coordinates: null, position: null, isMovedByUser: false }
}

function createBenchPlayers(idStart: string, numOfPlayers: number): NormalModePlayer[] {
  return Array.from({ length: numOfPlayers }, (_, playerIndex) => createBenchPlayer(`${idStart}-${playerIndex + 1}`))
}

function createTeam(idStart: string, { numOfSubs }: { numOfSubs: number }): NormalModeTeam {
  return {
    formationId: null,
    goalkeeper: createBenchPlayer(`${idStart}-goalkeeper`),
    starters: createBenchPlayers(`${idStart}-starter`, NUM_OF_STARTERS),
    subs: createBenchPlayers(`${idStart}-sub`, numOfSubs),
  }
}

export function createNormalModePlan({ isOpponentOn }: { isOpponentOn: boolean }): NormalModePlan {
  return {
    hasGoalkeepers: false,
    numberOfSubs: 0,
    hasSubGoalkeeper: false,
    isOpponentOn,
    attackingTeam: 'myTeam',
    ball: CENTRE_SPOT,
    myTeam: createTeam('my-team', { numOfSubs: MOST_SUBS }),
    opponent: createTeam('opponent', { numOfSubs: 0 }),
  }
}
