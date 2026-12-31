import { describe, expect, it } from 'vitest'
import { getFormationPositions } from '../../formations/playerPositions'
import type { TeamId } from '../teamId'
import { deepFreeze } from '../testHelpers'
import { chooseFormation, resetPlan } from './fmModeFormationChanges'
import { createTeam, type FmModePlan } from './fmModePlan'
import { chooseRole, movePlayer, namePlayer, setMyTeamPhase } from './fmModePlayerChanges'
import { findPlayer, listIdsAt, newPlan } from './testHelpers'

const GOALKEEPER = 'my-team-goalkeeper'
const LEFT_BACK = 'my-team-starter-1'
const LEFT_CENTRE_BACK = 'my-team-starter-2'
const STRIKER = 'my-team-starter-10'

const start = deepFreeze(newPlan())

function choose(plan: FmModePlan, teamId: TeamId, formationId: string): FmModePlan {
  return deepFreeze(chooseFormation(plan, { teamId, formationId }))
}

function role(plan: FmModePlan, playerId: string, roleId: string): FmModePlan {
  return deepFreeze(chooseRole(plan, { playerId, roleId }))
}

function defend(plan: FmModePlan): FmModePlan {
  return deepFreeze(setMyTeamPhase(plan, { myTeamPhase: 'outOfPossession' }))
}

function swapLeftBacks(plan: FmModePlan): FmModePlan {
  return deepFreeze(movePlayer(plan, { playerId: LEFT_CENTRE_BACK, position: { position: 'DL', indexFromLeft: 0 } }))
}

function listPositions({ players }: FmModePlan['myTeam']): string[] {
  return players.map(({ position }) => `${position.position} ${position.indexFromLeft}`).toSorted((first, second) => first.localeCompare(second))
}

function positionsAfter(plan: FmModePlan, teamId: TeamId) {
  return choose(plan, teamId, '4-4-2-2-dm')[teamId].players.map(({ position }) => position)
}

describe('choosing a formation', () => {
  it.each(['myTeam', 'opponent'] as const)('puts %s in the positions of the new formation', (teamId) => {
    const plan = choose(start, teamId, '3-4-3')

    expect(plan[teamId].formationId).toBe('3-4-3')
    expect(listPositions(plan[teamId])).toEqual(listPositions(createTeam(teamId, '3-4-3')))
  })

  it('keeps players in a position the new formation has', () => {
    const plan = choose(start, 'myTeam', '4-4-2')

    for (const playerId of [GOALKEEPER, LEFT_BACK, LEFT_CENTRE_BACK, STRIKER]) {
      expect(findPlayer(plan, playerId)?.position.position).toBe(findPlayer(start, playerId)?.position.position)
    }
  })

  it('keeps a dragged player in the position they were dragged to', () => {
    const plan = choose(swapLeftBacks(start), 'myTeam', '4-3-3')

    expect(findPlayer(plan, LEFT_CENTRE_BACK)?.position.position).toBe('DL')
  })

  it('keeps names', () => {
    const named = deepFreeze(namePlayer(start, { playerId: STRIKER, typedName: 'Sam' }))

    expect(findPlayer(choose(named, 'myTeam', '4-4-2'), STRIKER)?.name).toBe('Sam')
  })

  it('keeps a chosen role that exists in the new position and drops one that does not, in each phase', () => {
    const attacking = role(start, LEFT_BACK, 'in-possession-wing-back')
    const defending = role(defend(attacking), LEFT_BACK, 'out-of-possession-holding-full-back')

    const plan = choose(defending, 'myTeam', '5-3-2')

    expect(findPlayer(plan, LEFT_BACK)).toMatchObject({
      position: { position: 'WBL' },
      chosenRoleIds: { inPossession: 'in-possession-wing-back', outOfPossession: null },
    })
  })

  it.each([
    ['attacking', 'in-possession-wide-centre-back'],
    ['defending', 'out-of-possession-wide-centre-back'],
  ])('drops a wide centre back role chosen while %s when the back three ends', (phase, roleId) => {
    const backThree = choose(phase === 'attacking' ? start : defend(start), 'myTeam', '3-4-3')
    const [leftmost] = listIdsAt(backThree, 'myTeam', 'DC')
    const wide = role(backThree, leftmost!, roleId)

    const plan = choose(wide, 'myTeam', '4-3-3')

    expect(Object.values(findPlayer(plan, leftmost!)!.chosenRoleIds)).toEqual([null, null])
  })

  it('refuses an unknown formation', () => {
    expect(() => choose(start, 'myTeam', 'no-such-formation')).toThrow(RangeError)
  })
})

describe('a formation change that depends on the phase', () => {
  const twoMidfielders = deepFreeze({ ...start, myTeam: createTeam('myTeam', '4-3-3-2-dm'), opponent: createTeam('opponent', '4-3-3-2-dm') })

  it('gives a different result when attacking and defending', () => {
    expect(positionsAfter(defend(twoMidfielders), 'myTeam')).not.toEqual(positionsAfter(twoMidfielders, 'myTeam'))
  })

  it('measures the opponent in the opposite phase', () => {
    expect(positionsAfter(twoMidfielders, 'opponent')).toEqual(positionsAfter(defend(twoMidfielders), 'myTeam'))
  })
})

describe('resetting', () => {
  const chosen = choose(choose(start, 'myTeam', '4-4-2'), 'opponent', '3-4-3')
  const myTeamNamed = deepFreeze(namePlayer(chosen, { playerId: STRIKER, typedName: 'Sam' }))
  const bothNamed = deepFreeze(namePlayer(myTeamNamed, { playerId: 'opponent-starter-1', typedName: 'Alex' }))
  const changed = defend(role(bothNamed, LEFT_CENTRE_BACK, 'in-possession-advanced-centre-back'))

  it.each(['myTeam', 'opponent'] as const)('returns %s to its chosen formation with no names and default roles', (teamId) => {
    const plan = resetPlan(changed)

    expect(plan[teamId]).toEqual(createTeam(teamId, changed[teamId].formationId))
  })

  it('keeps the phase and the opponent setting', () => {
    expect(resetPlan(changed)).toMatchObject({ myTeamPhase: 'outOfPossession', isOpponentOn: false })
  })

  it('gives every player back the spot they started with', () => {
    const plan = resetPlan(swapLeftBacks(start))

    expect(findPlayer(plan, LEFT_BACK)?.position).toEqual({ position: 'DL', indexFromLeft: 0 })
    expect(plan.myTeam.players.map(({ position }) => position)).toEqual(getFormationPositions('4-3-3', { hasGoalkeeper: true }))
  })
})
