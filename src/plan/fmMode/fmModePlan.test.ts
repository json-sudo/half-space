import { describe, expect, it } from 'vitest'
import { getFormationPositions } from '../../formations/playerPositions'
import { createFmModePlan, createTeam, getTeamPhase, listTeamPositions } from './fmModePlan'
import { newPlan } from './testHelpers'

describe('a new FM mode plan', () => {
  it('has my team attacking in a 4-3-3 and an opponent switched off in a 4-2-3-1', () => {
    const plan = createFmModePlan()

    expect(plan).toMatchObject({ myTeamPhase: 'inPossession', isOpponentOn: false })
    expect(plan.myTeam.formationId).toBe('4-3-3')
    expect(plan.opponent.formationId).toBe('4-2-3-1')
  })

  it.each(['myTeam', 'opponent'] as const)('has 11 players for %s in the positions of its formation', (teamId) => {
    const { formationId, players } = createFmModePlan()[teamId]

    expect(players.map(({ position }) => position)).toEqual(getFormationPositions(formationId, { hasGoalkeeper: true }))
  })

  it('gives no player a name, a chosen role or a swap', () => {
    const { myTeam, opponent } = createFmModePlan()

    for (const player of [...myTeam.players, ...opponent.players]) {
      expect(player).toMatchObject({ name: null, chosenRoleIds: { inPossession: null, outOfPossession: null }, lastSwap: null })
    }
  })

  it('gives every player their own id', () => {
    const { myTeam, opponent } = createFmModePlan()
    const ids = [...myTeam.players, ...opponent.players].map(({ id }) => id)

    expect(new Set(ids).size).toBe(22)
    expect(ids.slice(0, 2)).toEqual(['my-team-goalkeeper', 'my-team-starter-1'])
    expect(ids.slice(11, 13)).toEqual(['opponent-goalkeeper', 'opponent-starter-1'])
  })
})

describe('the positions of a team', () => {
  it('lists where each player is, in player order', () => {
    const team = createTeam('myTeam', '4-3-3')
    const reversed = { ...team, players: team.players.toReversed() }

    expect(listTeamPositions(reversed)).toEqual(getFormationPositions('4-3-3', { hasGoalkeeper: true }).toReversed())
  })
})

describe('the phase of a team', () => {
  it.each([
    ['inPossession', 'outOfPossession'],
    ['outOfPossession', 'inPossession'],
  ] as const)('puts the opponent in the opposite phase when my team is %s', (myTeamPhase, opponentPhase) => {
    const plan = newPlan({ myTeamPhase })

    expect(getTeamPhase(plan, 'myTeam')).toBe(myTeamPhase)
    expect(getTeamPhase(plan, 'opponent')).toBe(opponentPhase)
  })
})
