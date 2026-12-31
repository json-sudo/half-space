import { describe, expect, it } from 'vitest'
import type { PlayerPosition } from '../../formations/playerPositions'
import type { PositionId } from '../../formations/schemas'
import { deepFreeze } from '../testHelpers'
import type { FmModePlan } from './fmModePlan'
import { chooseRole, movePlayer, namePlayer, setMyTeamPhase, setOpponent } from './fmModePlayerChanges'
import { findPlayer, listIdsAt, newPlan } from './testHelpers'

const LEFT_BACK = 'my-team-starter-1'
const LEFT_CENTRE_BACK = 'my-team-starter-2'
const RIGHT_CENTRE_BACK = 'my-team-starter-3'
const DEFENSIVE_MIDFIELDER = 'my-team-starter-5'
const STRIKER = 'my-team-starter-10'
const OPPONENT_CENTRE_BACK = 'opponent-starter-2'
const OPPONENT_CAM = 'opponent-starter-8'
const OPPONENT_STRIKER = 'opponent-starter-10'

const start = deepFreeze(newPlan())

function at(position: PositionId, indexFromLeft = 0): PlayerPosition {
  return { position, indexFromLeft }
}

function move(plan: FmModePlan, playerId: string, position: PlayerPosition): FmModePlan {
  return deepFreeze(movePlayer(plan, { playerId, position }))
}

function choose(plan: FmModePlan, playerId: string, roleId: string): FmModePlan {
  return deepFreeze(chooseRole(plan, { playerId, roleId }))
}

function defend(plan: FmModePlan): FmModePlan {
  return deepFreeze(setMyTeamPhase(plan, { myTeamPhase: 'outOfPossession' }))
}

function rolesOf(plan: FmModePlan, playerId: string) {
  return findPlayer(plan, playerId)?.chosenRoleIds
}

const backThree = move(start, LEFT_BACK, at('DC', 0))

describe('naming a player', () => {
  it('sets the name, with the spaces at both ends removed', () => {
    const plan = namePlayer(start, { playerId: 'opponent-goalkeeper', typedName: '  Alex ' })

    expect(findPlayer(plan, 'opponent-goalkeeper')?.name).toBe('Alex')
  })

  it('removes the name when it is empty', () => {
    const named = deepFreeze(namePlayer(start, { playerId: LEFT_BACK, typedName: 'Sam' }))

    const plan = namePlayer(named, { playerId: LEFT_BACK, typedName: ' ' })

    expect(findPlayer(plan, LEFT_BACK)?.name).toBeNull()
  })

  it('refuses an unknown player', () => {
    expect(() => namePlayer(start, { playerId: 'my-team-starter-11', typedName: 'Sam' })).toThrow(RangeError)
  })
})

describe('switching between attacking and defending', () => {
  it('changes only the phase', () => {
    expect(defend(start)).toEqual({ ...start, myTeamPhase: 'outOfPossession' })
  })
})

describe('turning the opponent on or off', () => {
  it('changes only the setting', () => {
    expect(setOpponent(start, { isOpponentOn: true })).toEqual({ ...start, isOpponentOn: true })
  })
})

describe('choosing a role', () => {
  it('remembers a role for each phase, for both teams', () => {
    const attacking = choose(
      choose(start, LEFT_CENTRE_BACK, 'in-possession-advanced-centre-back'),
      OPPONENT_CENTRE_BACK,
      'out-of-possession-covering-centre-back',
    )

    const defending = choose(
      choose(defend(attacking), LEFT_CENTRE_BACK, 'out-of-possession-stopping-centre-back'),
      OPPONENT_CENTRE_BACK,
      'in-possession-ball-playing-centre-back',
    )

    expect(rolesOf(defending, LEFT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-advanced-centre-back',
      outOfPossession: 'out-of-possession-stopping-centre-back',
    })
    expect(rolesOf(defending, OPPONENT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-ball-playing-centre-back',
      outOfPossession: 'out-of-possession-covering-centre-back',
    })
  })

  it.each([
    ['for another position', 'in-possession-poacher'],
    ['for the other phase', 'out-of-possession-centre-back'],
    ['only for the outer centre backs of a back three', 'in-possession-wide-centre-back'],
    ['that does not exist', 'in-possession-sweeper'],
  ])('refuses a role %s', (_, roleId) => {
    expect(() => choose(start, LEFT_CENTRE_BACK, roleId)).toThrow(RangeError)
  })

  it('refuses an unknown player', () => {
    expect(() => choose(start, 'my-team-starter-11', 'in-possession-centre-back')).toThrow(RangeError)
  })
})

describe('moving a player', () => {
  it('swaps them with the player in a full position', () => {
    const plan = move(start, LEFT_CENTRE_BACK, at('DL'))

    expect(findPlayer(plan, LEFT_CENTRE_BACK)?.position).toEqual(at('DL'))
    expect(findPlayer(plan, LEFT_BACK)?.position).toEqual(at('DC', 0))
    expect(listIdsAt(plan, 'myTeam', 'DC')).toEqual([LEFT_BACK, RIGHT_CENTRE_BACK])
  })

  it.each([
    ['left', 0, [LEFT_BACK, LEFT_CENTRE_BACK, RIGHT_CENTRE_BACK]],
    ['middle', 1, [LEFT_CENTRE_BACK, LEFT_BACK, RIGHT_CENTRE_BACK]],
    ['right', 2, [LEFT_CENTRE_BACK, RIGHT_CENTRE_BACK, LEFT_BACK]],
  ])('lets them join on the %s of a position with room', (_, indexFromLeft, order) => {
    const plan = move(start, LEFT_BACK, at('DC', indexFromLeft))

    expect(listIdsAt(plan, 'myTeam', 'DC')).toEqual(order)
    expect(
      plan.myTeam.players
        .filter(({ position }) => position.position === 'DC')
        .map(({ position }) => position.indexFromLeft)
        .toSorted((first, second) => first - second),
    ).toEqual([0, 1, 2])
  })

  it('renumbers the position they leave', () => {
    const plan = move(start, LEFT_CENTRE_BACK, at('DM', 1))

    expect(findPlayer(plan, RIGHT_CENTRE_BACK)?.position).toEqual(at('DC', 0))
    expect(listIdsAt(plan, 'myTeam', 'DM')).toEqual([DEFENSIVE_MIDFIELDER, LEFT_CENTRE_BACK])
  })

  it('gives them a new order within their own position', () => {
    const plan = move(start, LEFT_CENTRE_BACK, at('DC', 1))

    expect(listIdsAt(plan, 'myTeam', 'DC')).toEqual([RIGHT_CENTRE_BACK, LEFT_CENTRE_BACK])
  })

  it('swaps the two players when they move within their own full position', () => {
    const plan = move(backThree, LEFT_BACK, at('DC', 2))

    expect(listIdsAt(plan, 'myTeam', 'DC')).toEqual([RIGHT_CENTRE_BACK, LEFT_CENTRE_BACK, LEFT_BACK])
  })

  it('moves an opponent player', () => {
    const plan = move(start, OPPONENT_STRIKER, at('AMC', 0))

    expect(listIdsAt(plan, 'opponent', 'AMC')).toEqual([OPPONENT_STRIKER, OPPONENT_CAM])
    expect(plan.myTeam).toBe(start.myTeam)
  })

  it.each([
    ['a goalkeeper is moved', 'my-team-goalkeeper', at('ST')],
    ['anyone is moved into goal', STRIKER, at('GK')],
  ])('changes nothing when %s', (_, playerId, position) => {
    expect(movePlayer(start, { playerId, position })).toBe(start)
  })

  it.each([
    ['beyond the end of a position with room', at('DC', 3)],
    ['beyond the end of a full position', at('DL', 1)],
    ['before the start', at('DC', -1)],
    ['not a whole number', at('DC', 0.5)],
  ])('refuses an order %s', (_, position) => {
    expect(() => movePlayer(start, { playerId: STRIKER, position })).toThrow(RangeError)
  })

  it('refuses an unknown player', () => {
    expect(() => movePlayer(start, { playerId: 'my-team-starter-11', position: at('ST') })).toThrow(RangeError)
  })
})

describe('chosen roles after a move', () => {
  it('keeps a role that exists in the new position and drops one that does not, in each phase', () => {
    const attacking = choose(start, LEFT_BACK, 'in-possession-wing-back')
    const defending = choose(defend(attacking), LEFT_BACK, 'out-of-possession-holding-full-back')

    const plan = move(defending, LEFT_BACK, at('WBL'))

    expect(rolesOf(plan, LEFT_BACK)).toEqual({ inPossession: 'in-possession-wing-back', outOfPossession: null })
  })

  it('checks both players in a swap, in each phase', () => {
    const attacking = choose(choose(start, LEFT_BACK, 'in-possession-inside-full-back'), LEFT_CENTRE_BACK, 'in-possession-advanced-centre-back')
    const fullBackDefending = choose(defend(attacking), LEFT_BACK, 'out-of-possession-holding-full-back')
    const bothDefending = choose(fullBackDefending, LEFT_CENTRE_BACK, 'out-of-possession-covering-centre-back')

    const plan = move(bothDefending, LEFT_CENTRE_BACK, at('DL'))

    for (const playerId of [LEFT_BACK, LEFT_CENTRE_BACK]) {
      expect(rolesOf(plan, playerId)).toEqual({ inPossession: null, outOfPossession: null })
    }
  })

  it('drops a wide centre back role in each phase when a teammate ends the back three', () => {
    const attacking = choose(backThree, RIGHT_CENTRE_BACK, 'in-possession-wide-centre-back')
    const wide = choose(defend(attacking), RIGHT_CENTRE_BACK, 'out-of-possession-wide-centre-back')

    const plan = move(wide, LEFT_BACK, at('DL'))

    expect(rolesOf(wide, RIGHT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-wide-centre-back',
      outOfPossession: 'out-of-possession-wide-centre-back',
    })
    expect(rolesOf(plan, RIGHT_CENTRE_BACK)).toEqual({ inPossession: null, outOfPossession: null })
  })
})
