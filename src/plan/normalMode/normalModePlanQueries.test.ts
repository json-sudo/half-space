import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testHelpers'
import type { TeamId } from '../teamId'
import { createNormalModePlan, type NormalModePlan, type NormalModePlayer, type NormalModeTeam } from './normalModePlan'
import type { NormalModeChange } from './normalModeChange'
import { canReset, countStartersNeededToSwitch, countSubsSentToBench, getPlayersOnPitch } from './normalModePlanQueries'
import { movePlayer } from './playerChanges'
import { newPlan, withFormationId } from './testHelpers'

function onPitch(player: NormalModePlayer): NormalModePlayer {
  return { ...player, coordinates: { x: 50, y: 50 } }
}

function teamOnPitch(team: NormalModeTeam): NormalModeTeam {
  return { ...team, goalkeeper: onPitch(team.goalkeeper), starters: team.starters.map(onPitch), subs: team.subs.map(onPitch) }
}

function planWithEveryoneOnPitch(): NormalModePlan {
  const plan = createNormalModePlan({ isOpponentOn: true })

  return { ...plan, hasGoalkeepers: true, numberOfSubs: 15, myTeam: teamOnPitch(plan.myTeam), opponent: teamOnPitch(plan.opponent) }
}

function idsOnPitch(plan: NormalModePlan) {
  const { myTeam, opponent } = getPlayersOnPitch(deepFreeze(plan))

  return { myTeam: myTeam.map(({ id }) => id), opponent: opponent.map(({ id }) => id) }
}

describe('the players on the pitch', () => {
  it('include goalkeepers, starters and subs when all are switched on', () => {
    const { myTeam, opponent } = idsOnPitch(planWithEveryoneOnPitch())

    expect(myTeam).toHaveLength(26)
    expect(opponent).toHaveLength(11)
  })

  it('leave out everyone on the bench', () => {
    expect(idsOnPitch(createNormalModePlan({ isOpponentOn: true }))).toEqual({ myTeam: [], opponent: [] })
  })

  it('leave out the goalkeepers when goalkeepers are off', () => {
    const { myTeam, opponent } = idsOnPitch({ ...planWithEveryoneOnPitch(), hasGoalkeepers: false })

    expect(myTeam).not.toContain('my-team-goalkeeper')
    expect(opponent).not.toContain('opponent-goalkeeper')
  })

  it('leave out hidden subs, the highest numbers first', () => {
    const { myTeam } = idsOnPitch({ ...planWithEveryoneOnPitch(), numberOfSubs: 9 })

    expect(myTeam).toContain('my-team-sub-9')
    expect(myTeam).not.toContain('my-team-sub-10')
  })

  it('leave out the opponent when the opponent is off', () => {
    expect(idsOnPitch({ ...planWithEveryoneOnPitch(), isOpponentOn: false }).opponent).toEqual([])
  })
})

function fullTeamsWithFormation(): NormalModePlan {
  return withFormationId(planWithEveryoneOnPitch(), 'myTeam', '4-4-2')
}

function withStarterOnPitch(plan: NormalModePlan): NormalModePlan {
  return movePlayer(plan, { playerId: 'my-team-starter-1', coordinates: { x: 50, y: 50 } })
}

describe('Reset', () => {
  it('is not available until a team has a formation', () => {
    expect(canReset(withStarterOnPitch(newPlan()))).toBe(false)
  })

  it.each(['myTeam', 'opponent'] as const)('is available once %s has a formation and a player is on the pitch', (teamId) => {
    expect(canReset(withStarterOnPitch(withFormationId(newPlan(), teamId, '4-4-2')))).toBe(true)
  })

  it('is available when only a switched-off opponent has a formation and a player is on the pitch', () => {
    expect(canReset(withStarterOnPitch(withFormationId(newPlan({ isOpponentOn: false }), 'opponent', '4-4-2')))).toBe(true)
  })

  it.each(['myTeam', 'opponent'] as const)('is not available on an empty pitch, even when %s has a formation', (teamId) => {
    expect(canReset(withFormationId(newPlan(), teamId, '4-4-2'))).toBe(false)
  })

  it('is not available when the only players with coordinates are switched off', () => {
    const plan = { ...planWithEveryoneOnPitch(), isOpponentOn: false, myTeam: newPlan().myTeam }

    expect(canReset(withFormationId(plan, 'opponent', '4-4-2'))).toBe(false)
  })
})

function withStartersOnBench(plan: NormalModePlan, teamId: TeamId, numOfStarters: number): NormalModePlan {
  const starters = plan[teamId].starters.map((starter, playerIndex) => (playerIndex < numOfStarters ? { ...starter, coordinates: null } : starter))

  return { ...plan, [teamId]: { ...plan[teamId], starters } }
}

describe('the starters needed to switch the attacking team', () => {
  const everyone = planWithEveryoneOnPitch()

  it.each([
    ['my team is missing 3', withStartersOnBench(everyone, 'myTeam', 3), { myTeam: 3, opponent: 0 }],
    ['the opponent is missing 6', withStartersOnBench(everyone, 'opponent', 6), { myTeam: 0, opponent: 6 }],
    ['both are missing some', withStartersOnBench(withStartersOnBench(everyone, 'myTeam', 1), 'opponent', 10), { myTeam: 1, opponent: 10 }],
    ['both are full', everyone, { myTeam: 0, opponent: 0 }],
    ['my team is on its own', { ...withStartersOnBench(everyone, 'myTeam', 3), isOpponentOn: false }, { myTeam: 0, opponent: 0 }],
    ['nobody is on the pitch', newPlan(), { myTeam: 0, opponent: 0 }],
  ])('are counted when %s', (_, plan, needed) => {
    expect(countStartersNeededToSwitch(deepFreeze(plan))).toEqual(needed)
  })
})

describe('the subs sent to the bench', () => {
  const chooseMine: NormalModeChange = { type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' }
  const reset: NormalModeChange = { type: 'reset' }
  const switchAttack: NormalModeChange = { type: 'switchAttackingTeam' }

  it.each([
    ['choosing my formation', chooseMine],
    ['Reset', reset],
    ['a swap', switchAttack],
  ])('are counted for %s, without the hidden ones', (_, change) => {
    expect(countSubsSentToBench(deepFreeze({ ...fullTeamsWithFormation(), numberOfSubs: 9 }), change)).toBe(9)
  })

  it('are only those on the pitch', () => {
    const plan = fullTeamsWithFormation()
    const subs = plan.myTeam.subs.map((sub, subIndex) => (subIndex < 2 ? sub : { ...sub, coordinates: null }))

    expect(countSubsSentToBench({ ...plan, myTeam: { ...plan.myTeam, subs } }, chooseMine)).toBe(2)
  })

  it('are none for Reset when no team has a formation', () => {
    expect(countSubsSentToBench(planWithEveryoneOnPitch(), reset)).toBe(0)
  })

  it.each<[string, (plan: NormalModePlan) => NormalModePlan]>([
    ['the opponent is off', (plan) => ({ ...plan, isOpponentOn: false })],
    ['my team is not full', (plan) => ({ ...plan, myTeam: newPlan().myTeam })],
    ['the opponent is not full', (plan) => ({ ...plan, opponent: newPlan().opponent })],
  ])('are none for switching the attacking team when %s', (_, change) => {
    expect(countSubsSentToBench(change(planWithEveryoneOnPitch()), switchAttack)).toBe(0)
  })

  it.each<NormalModeChange>([
    { type: 'movePlayer', playerId: 'my-team-sub-1', coordinates: { x: 1, y: 1 } },
    { type: 'takePlayerOff', playerId: 'my-team-sub-1' },
    { type: 'moveBall', coordinates: { x: 1, y: 1 } },
    { type: 'namePlayer', playerId: 'my-team-sub-1', typedName: 'Sam' },
    { type: 'chooseFormation', teamId: 'opponent', formationId: '4-4-2' },
    { type: 'setGoalkeepers', hasGoalkeepers: false },
    { type: 'setNumberOfSubs', numberOfSubs: 0 },
    { type: 'setSubGoalkeeper', hasSubGoalkeeper: true },
    { type: 'setOpponent', isOpponentOn: false },
    { type: 'clear' },
  ])('are none for the change $type', (change) => {
    expect(countSubsSentToBench(fullTeamsWithFormation(), change)).toBe(0)
  })
})
