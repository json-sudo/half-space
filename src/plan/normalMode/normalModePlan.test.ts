import { describe, expect, it } from 'vitest'
import { createNormalModePlan, type NormalModePlayer } from './normalModePlan'

function benchPlayer(id: string): NormalModePlayer {
  return { id, name: null, coordinates: null, position: null, isMovedByUser: false }
}

function benchPlayers(idStart: string, numOfPlayers: number): NormalModePlayer[] {
  return Array.from({ length: numOfPlayers }, (_, playerIndex) => benchPlayer(`${idStart}-${playerIndex + 1}`))
}

const newPlanWithoutOpponentSetting = {
  hasGoalkeepers: false,
  numberOfSubs: 0,
  hasSubGoalkeeper: false,
  attackingTeam: 'myTeam',
  ball: { x: 50, y: 50 },
  myTeam: {
    formationId: null,
    goalkeeper: benchPlayer('my-team-goalkeeper'),
    starters: benchPlayers('my-team-starter', 10),
    subs: benchPlayers('my-team-sub', 15),
  },
  opponent: {
    formationId: null,
    goalkeeper: benchPlayer('opponent-goalkeeper'),
    starters: benchPlayers('opponent-starter', 10),
    subs: [],
  },
}

describe('a new Normal mode plan', () => {
  it('has the opponent off on desktop, with everyone on the bench', () => {
    expect(createNormalModePlan({ isOpponentOn: false })).toEqual({ ...newPlanWithoutOpponentSetting, isOpponentOn: false })
  })

  it('has the opponent on on mobile, with everyone on the bench', () => {
    expect(createNormalModePlan({ isOpponentOn: true })).toEqual({ ...newPlanWithoutOpponentSetting, isOpponentOn: true })
  })

  it('gives every player their own id', () => {
    const { myTeam, opponent } = createNormalModePlan({ isOpponentOn: true })
    const ids = [myTeam, opponent].flatMap(({ goalkeeper, starters, subs }) => [goalkeeper, ...starters, ...subs].map(({ id }) => id))

    expect(new Set(ids).size).toBe(ids.length)
  })
})
