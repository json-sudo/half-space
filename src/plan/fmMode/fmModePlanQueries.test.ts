import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import { getFormationPositions } from '../../formations/playerPositions'
import type { PositionId } from '../../formations/schemas'
import { deepFreeze } from '../testHelpers'
import { chooseFormation } from './fmModeFormationChanges'
import type { FmModePlan } from './fmModePlan'
import { getAttackingTeam, getMyPlayers, listVisitingOrder } from './fmModePlanQueries'
import { movePlayer } from './fmModePlayerChanges'
import { findPlayer, newPlan } from './testHelpers'

function startersOf(idStart: string, numbers: readonly number[]): string[] {
  return numbers.map((number) => `${idStart}-starter-${number}`)
}

function wholeTeam(idStart: string): string[] {
  return [`${idStart}-goalkeeper`, ...startersOf(idStart, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])]
}

function withPlayerMovedTo(plan: FmModePlan, playerId: string, position: PositionId, indexFromLeft = 0): FmModePlan {
  return movePlayer(plan, { playerId, position: { position, indexFromLeft } })
}

function labelsAndCoordinates(plan: FmModePlan) {
  return getMyPlayers(deepFreeze(plan)).map(({ label, coordinates }) => [label, coordinates.x, coordinates.y])
}

describe('my players in FM mode', () => {
  it('have their labels and starting coordinates when my team is attacking', () => {
    expect(labelsAndCoordinates(newPlan())).toEqual([
      ['GK', 50, 9],
      ['DL', 17, 31],
      ['DCL', 37, 27],
      ['DCR', 63, 27],
      ['DR', 83, 31],
      ['DM', 50, 44],
      ['MCL', 37, 56],
      ['MCR', 63, 56],
      ['AML', 17, 71],
      ['AMR', 83, 71],
      ['ST', 50, 81],
    ])
  })

  it('stand on their out of possession coordinates when my team is defending', () => {
    expect(labelsAndCoordinates(newPlan({ myTeamPhase: 'outOfPossession' })).map(([, , y]) => y)).toEqual([9, 29, 24, 24, 29, 40, 54, 54, 66, 66, 77])
  })

  it('take the label and coordinates of the position they are moved to', () => {
    const moved = labelsAndCoordinates(withPlayerMovedTo(newPlan(), 'my-team-starter-6', 'AMC'))

    expect(moved[6]).toEqual(['AMC', 50, 68])
    expect(moved[7]).toEqual(['MC', 50, 56])
  })

  it('keep everything the plan holds about them', () => {
    const plan = deepFreeze(newPlan())

    expect(getMyPlayers(plan)).toMatchObject(plan.myTeam.players)
  })
})

describe('the order players are visited in', () => {
  it('starts with my goalkeeper and goes from the defence up, left to right', () => {
    expect(listVisitingOrder(deepFreeze(newPlan()))).toEqual(wholeTeam('my-team'))
  })

  it.each(getFormationsForMode('fm').map(({ id }) => id))('follows the list of %s once it is chosen', (formationId) => {
    const plan = deepFreeze(chooseFormation(newPlan(), { teamId: 'myTeam', formationId }))
    const visited = listVisitingOrder(plan).map((playerId) => findPlayer(plan, playerId)?.position)

    expect(visited).toEqual(getFormationPositions(formationId, { hasGoalkeeper: true }))
  })

  it('follows a player to a position the formation does not have', () => {
    const plan = withPlayerMovedTo(newPlan(), 'my-team-starter-6', 'AMC')

    expect(listVisitingOrder(deepFreeze(plan))).toEqual(['my-team-goalkeeper', ...startersOf('my-team', [1, 2, 3, 4, 5, 7, 8, 6, 9, 10])])
  })

  it('puts a wing back between the full back and the centre backs', () => {
    const plan = withPlayerMovedTo(newPlan(), 'my-team-starter-5', 'WBL')

    expect(listVisitingOrder(deepFreeze(plan))).toEqual(['my-team-goalkeeper', ...startersOf('my-team', [1, 5, 2, 3, 4, 6, 7, 8, 9, 10])])
  })

  it('exchanges the turns of two players who swap', () => {
    const plan = withPlayerMovedTo(newPlan(), 'my-team-starter-1', 'DR')

    expect(listVisitingOrder(deepFreeze(plan))).toEqual(['my-team-goalkeeper', ...startersOf('my-team', [4, 2, 3, 1, 5, 6, 7, 8, 9, 10])])
  })

  it('takes my whole team before an opponent that is on', () => {
    const plan = deepFreeze(newPlan({ isOpponentOn: true }))

    expect(listVisitingOrder(plan)).toEqual([...wholeTeam('my-team'), ...wholeTeam('opponent')])
  })
})

describe('the attacking team in FM mode', () => {
  it.each([
    { myTeamPhase: 'inPossession' as const, attackingTeam: 'myTeam' },
    { myTeamPhase: 'outOfPossession' as const, attackingTeam: 'opponent' },
  ])('is $attackingTeam when my team is $myTeamPhase', ({ myTeamPhase, attackingTeam }) => {
    expect(getAttackingTeam({ ...newPlan(), myTeamPhase })).toBe(attackingTeam)
  })
})
