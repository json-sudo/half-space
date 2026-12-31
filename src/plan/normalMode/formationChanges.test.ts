import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import { deepFreeze } from '../testHelpers'
import { chooseFormation, clearPlan, resetPlan } from './formationChanges'
import type { TeamId } from '../teamId'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'
import { movePlayer, namePlayer, takePlayerOff } from './playerChanges'
import { setOpponent } from './settingChanges'
import { findPlayer, newPlan, withPlayerAt } from './testHelpers'

function choose(plan: NormalModePlan, teamId: TeamId, formationId: string): NormalModePlan {
  return deepFreeze(chooseFormation(deepFreeze(plan), { teamId, formationId }))
}

function findByPosition({ myTeam }: NormalModePlan, position: string, indexFromLeft = 0): NormalModePlayer | undefined {
  return myTeam.starters.find((player) => player.position?.position === position && player.position.indexFromLeft === indexFromLeft)
}

function planWithSubOnPitch(settings: Partial<NormalModePlan> = {}): NormalModePlan {
  const plan = newPlan({ numberOfSubs: 9, ...settings })

  return movePlayer(movePlayer(plan, { playerId: 'my-team-sub-1', coordinates: { x: 5, y: 5 } }), {
    playerId: 'my-team-sub-12',
    coordinates: { x: 6, y: 6 },
  })
}

describe('choosing a formation', () => {
  it('puts all 10 starters on its starting coordinates', () => {
    const plan = choose(newPlan(), 'myTeam', '4-4-2')

    expect(plan.myTeam.formationId).toBe('4-4-2')
    expect(plan.myTeam.starters.map(({ position }) => position?.position)).toEqual(['DL', 'DC', 'DC', 'DR', 'ML', 'MC', 'MC', 'MR', 'ST', 'ST'])
    expect(findByPosition(plan, 'DL')).toEqual({
      id: 'my-team-starter-1',
      name: null,
      position: { position: 'DL', indexFromLeft: 0 },
      coordinates: { x: 17, y: 31 },
      isMovedByUser: false,
    })
  })

  it('turns the defending team to face the attack', () => {
    const plan = choose(newPlan(), 'opponent', '4-4-2')

    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates).toEqual({ x: 83, y: 69 })
  })

  it('sends all subs to the bench, including hidden ones', () => {
    const plan = choose(planWithSubOnPitch(), 'myTeam', '4-4-2')

    expect(plan.myTeam.subs.filter(({ coordinates }) => coordinates !== null)).toEqual([])
  })

  it('still sees a left back dragged up front as a left back', () => {
    const dragged = movePlayer(choose(newPlan(), 'myTeam', '4-4-2'), { playerId: 'my-team-starter-1', coordinates: { x: 50, y: 95 } })

    const plan = choose(dragged, 'myTeam', '4-3-3')

    expect(findByPosition(plan, 'DL')).toMatchObject({ id: 'my-team-starter-1', coordinates: { x: 17, y: 31 }, isMovedByUser: false })
  })

  it('measures a player without a position label from where they stand', () => {
    const broughtOn = movePlayer(newPlan(), { playerId: 'my-team-starter-10', coordinates: { x: 63, y: 81 } })

    const plan = choose(broughtOn, 'myTeam', '4-4-2')

    expect(findByPosition(plan, 'ST', 1)?.id).toBe('my-team-starter-10')
  })

  it('moves the team back to its starting coordinates when the same formation is chosen again', () => {
    const chosen = choose(newPlan(), 'myTeam', '4-4-2')
    const dragged = movePlayer(chosen, { playerId: 'my-team-starter-3', coordinates: { x: 90, y: 90 } })

    expect(choose(dragged, 'myTeam', '4-4-2')).toEqual(chosen)
  })

  it('keeps names, settings and the ball where they are', () => {
    const before = namePlayer(newPlan({ ball: { x: 10, y: 20 } }), { playerId: 'my-team-starter-1', typedName: 'Sam' })

    const plan = choose(before, 'myTeam', '4-4-2')

    expect(plan.ball).toEqual({ x: 10, y: 20 })
    expect(findPlayer(plan, 'my-team-starter-1')?.name).toBe('Sam')
  })

  describe.each([
    ['moved', (plan: NormalModePlan) => movePlayer(plan, { playerId: 'my-team-goalkeeper', coordinates: { x: 30, y: 40 } })],
    ['taken off', (plan: NormalModePlan) => takePlayerOff(plan, { playerId: 'my-team-goalkeeper' })],
  ])('with a goalkeeper who was %s', (_, change) => {
    it('puts them back in goal when goalkeepers are on', () => {
      const plan = choose(change(newPlan({ hasGoalkeepers: true })), 'myTeam', '4-4-2')

      expect(plan.myTeam.goalkeeper).toMatchObject({ coordinates: { x: 50, y: 9 }, isMovedByUser: false })
    })

    it('leaves them alone when goalkeepers are off', () => {
      const before = change(newPlan())

      expect(choose(before, 'myTeam', '4-4-2').myTeam.goalkeeper).toEqual(before.myTeam.goalkeeper)
    })
  })

  it.each([
    ['does not exist', '1-1-8'],
    ['is only offered in FM mode', '4-3-3-2-dm'],
  ])('refuses a formation that %s', (_, formationId) => {
    expect(() => chooseFormation(newPlan(), { teamId: 'myTeam', formationId })).toThrow(RangeError)
  })
})

describe('Reset', () => {
  it('puts each team with a formation back and centres the ball', () => {
    const chosen = choose(choose(newPlan({ hasGoalkeepers: true }), 'myTeam', '4-4-2'), 'opponent', '4-3-3')
    const dragged = movePlayer(movePlayer(chosen, { playerId: 'my-team-goalkeeper', coordinates: { x: 30, y: 40 } }), {
      playerId: 'opponent-starter-1',
      coordinates: { x: 30, y: 40 },
    })

    expect(resetPlan(deepFreeze({ ...dragged, ball: { x: 1, y: 1 } }))).toEqual(chosen)
  })

  it('leaves a team without a formation where it is, apart from its subs', () => {
    const chosen = choose(planWithSubOnPitch(), 'opponent', '4-4-2')
    const builtByHand = movePlayer(movePlayer(chosen, { playerId: 'my-team-starter-1', coordinates: { x: 30, y: 40 } }), {
      playerId: 'my-team-sub-1',
      coordinates: { x: 5, y: 5 },
    })
    const before = deepFreeze(namePlayer(builtByHand, { playerId: 'my-team-sub-1', typedName: 'Sam' }))

    const plan = resetPlan(before)

    expect(plan.myTeam.starters).toEqual(before.myTeam.starters)
    expect(findPlayer(plan, 'my-team-sub-1')).toMatchObject({ name: 'Sam', coordinates: null })
    expect(plan.numberOfSubs).toBe(9)
    expect(plan.isOpponentOn).toBe(true)
  })

  it('includes a switched-off opponent', () => {
    const withMyPlayer = movePlayer(newPlan({ isOpponentOn: false }), { playerId: 'my-team-starter-1', coordinates: { x: 5, y: 5 } })
    const chosen = choose(withMyPlayer, 'opponent', '4-4-2')
    const dragged = movePlayer(chosen, { playerId: 'opponent-starter-1', coordinates: { x: 30, y: 40 } })

    expect(resetPlan(deepFreeze(dragged))).toEqual(chosen)
  })

  it('changes nothing on an empty pitch, so a switched-off opponent keeps its formation', () => {
    const before = choose(newPlan({ isOpponentOn: false, ball: { x: 1, y: 1 } }), 'opponent', '4-4-2')

    expect(resetPlan(before)).toBe(before)
  })

  it('changes nothing when no team has a formation', () => {
    const before = deepFreeze({ ...planWithSubOnPitch(), ball: { x: 1, y: 1 } })

    expect(resetPlan(before)).toBe(before)
  })
})

describe('Clear', () => {
  it('removes players, names and formations, centres the ball and keeps the settings', () => {
    const settings = { hasGoalkeepers: true, numberOfSubs: 12, hasSubGoalkeeper: true, isOpponentOn: false, attackingTeam: 'opponent' } as const
    const chosen = choose(choose(newPlan(settings), 'myTeam', '4-4-2'), 'opponent', '4-3-3')
    const named = namePlayer(namePlayer(chosen, { playerId: 'opponent-starter-1', typedName: 'Alex' }), {
      playerId: 'my-team-sub-15',
      typedName: 'Sam',
    })
    const moved = movePlayer(named, { playerId: 'my-team-sub-15', coordinates: { x: 5, y: 5 } })

    expect(clearPlan(deepFreeze({ ...moved, ball: { x: 1, y: 1 } }))).toEqual(newPlan(settings))
  })
})

// 4-2-3-1 defending against 4-3-3 has two pairs of opponents on the same spots before anyone makes room
function overlappingMatchup(): NormalModePlan {
  return choose(choose(newPlan(), 'myTeam', '4-3-3'), 'opponent', '4-2-3-1')
}

function listDefendersWhoMadeRoom(plan: NormalModePlan) {
  const raw = choose(newPlan(), 'opponent', '4-2-3-1').opponent.starters

  return plan.opponent.starters.filter(({ coordinates }, playerIndex) => coordinates?.y !== raw[playerIndex]?.coordinates?.y)
}

describe('making room after the app moves players into a formation', () => {
  it('moves the defending team, whichever team is chosen last', () => {
    const opponentFirst = choose(choose(newPlan(), 'opponent', '4-2-3-1'), 'myTeam', '4-3-3')

    expect(listDefendersWhoMadeRoom(overlappingMatchup()).length).toBeGreaterThan(0)
    expect(opponentFirst).toEqual(overlappingMatchup())
  })

  it('happens on Reset once both teams are back', () => {
    const dragged = movePlayer(overlappingMatchup(), { playerId: 'opponent-starter-5', coordinates: { x: 1, y: 1 } })

    expect(resetPlan(deepFreeze(dragged))).toEqual(overlappingMatchup())
  })
})

function listCoordinates({ starters }: NormalModeTeam) {
  return starters.map(({ coordinates }) => `${coordinates?.x},${coordinates?.y}`).toSorted()
}

function switchOpponent(plan: NormalModePlan, isOpponentOn: boolean): NormalModePlan {
  return deepFreeze(setOpponent(plan, { isOpponentOn }))
}

describe('moving back', () => {
  const formationIds = getFormationsForMode('normal').map(({ id }) => id)
  const defendingPlan = choose(newPlan(), 'opponent', '4-2-3-1')

  it.each([
    ['on', true],
    ['off in between', false],
  ])('gives the same coordinates as the second attacking formation alone, with the opponent %s', (_, staysOn) => {
    for (const secondId of formationIds) {
      const alone = choose(defendingPlan, 'myTeam', secondId)

      for (const firstId of formationIds) {
        const afterFirst = choose(defendingPlan, 'myTeam', firstId)
        const after = switchOpponent(choose(switchOpponent(afterFirst, staysOn), 'myTeam', secondId), true)

        expect(after.opponent, `${firstId} then ${secondId}`).toEqual(alone.opponent)
        expect(listCoordinates(after.myTeam), `${firstId} then ${secondId}`).toEqual(listCoordinates(alone.myTeam))
      }
    }
  })

  it('leaves a defender the user dragged where they are', () => {
    const dragged = movePlayer(overlappingMatchup(), { playerId: 'opponent-starter-1', coordinates: { x: 2, y: 2 } })

    const plan = choose(dragged, 'myTeam', '4-4-2')

    expect(findPlayer(plan, 'opponent-starter-1')).toMatchObject({ coordinates: { x: 2, y: 2 }, isMovedByUser: true })
  })

  it('leaves a player brought on from the bench where they are', () => {
    const broughtOn = withPlayerAt(newPlan(), 'opponent-starter-1', { x: 2, y: 2 })

    const plan = choose(broughtOn, 'myTeam', '4-4-2')

    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates).toEqual({ x: 2, y: 2 })
  })
})
