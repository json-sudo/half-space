import { describe, expect, it } from 'vitest'
import type { PlayerPosition } from '../../formations/playerPositions'
import type { PositionId } from '../../formations/schemas'
import { deepFreeze } from '../testHelpers'
import type { FmModePlan } from './fmModePlan'
import { chooseRole, movePlayer, namePlayer, setMyTeamPhase, setOpponent } from './fmModePlayerChanges'
import { findPlayer, listIdsAt, newPlan, playedRoles } from './testHelpers'

const LEFT_BACK = 'my-team-starter-1'
const LEFT_CENTRE_BACK = 'my-team-starter-2'
const RIGHT_CENTRE_BACK = 'my-team-starter-3'
const RIGHT_BACK = 'my-team-starter-4'
const DEFENSIVE_MIDFIELDER = 'my-team-starter-5'
const LEFT_WINGER = 'my-team-starter-8'
const RIGHT_WINGER = 'my-team-starter-9'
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

function chooseInBothPhases(plan: FmModePlan, playerId: string, inPossessionRoleId: string, outOfPossessionRoleId: string): FmModePlan {
  const attacking = choose(plan, playerId, inPossessionRoleId)
  const defending = choose(defend(attacking), playerId, outOfPossessionRoleId)

  return deepFreeze(setMyTeamPhase(defending, { myTeamPhase: 'inPossession' }))
}

function swapPartnerOf(plan: FmModePlan, playerId: string): string | null {
  return findPlayer(plan, playerId)?.lastSwap?.otherPlayerId ?? null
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
  it('gives the default role in each phase while the position does not allow the chosen one, and the chosen one on the way back', () => {
    const attacking = choose(start, LEFT_BACK, 'in-possession-inside-full-back')
    const defending = choose(defend(attacking), LEFT_BACK, 'out-of-possession-holding-full-back')

    const away = move(defending, LEFT_BACK, at('WBL'))
    const back = move(away, LEFT_BACK, at('DL'))

    expect(playedRoles(away, LEFT_BACK)).toEqual({ inPossession: 'in-possession-wing-back', outOfPossession: 'out-of-possession-wing-back' })
    expect(playedRoles(back, LEFT_BACK)).toEqual({
      inPossession: 'in-possession-inside-full-back',
      outOfPossession: 'out-of-possession-holding-full-back',
    })
  })

  it('keeps a chosen role in a new position that allows it', () => {
    const chosen = choose(start, LEFT_BACK, 'in-possession-playmaking-wing-back')

    const plan = move(chosen, LEFT_BACK, at('WBL'))

    expect(playedRoles(plan, LEFT_BACK).inPossession).toBe('in-possession-playmaking-wing-back')
  })

  it('gives both players in a swap their default roles, and their chosen ones when they swap back', () => {
    const attacking = choose(choose(start, LEFT_BACK, 'in-possession-inside-full-back'), LEFT_CENTRE_BACK, 'in-possession-advanced-centre-back')
    const fullBackDefending = choose(defend(attacking), LEFT_BACK, 'out-of-possession-holding-full-back')
    const bothDefending = choose(fullBackDefending, LEFT_CENTRE_BACK, 'out-of-possession-covering-centre-back')

    const swapped = move(bothDefending, LEFT_CENTRE_BACK, at('DL'))
    const swappedBack = move(swapped, LEFT_BACK, at('DL'))

    expect(playedRoles(swapped, LEFT_BACK)).toEqual({ inPossession: 'in-possession-centre-back', outOfPossession: 'out-of-possession-centre-back' })
    expect(playedRoles(swapped, LEFT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-full-back',
      outOfPossession: 'out-of-possession-full-back',
    })
    expect(playedRoles(swappedBack, LEFT_BACK)).toEqual({
      inPossession: 'in-possession-inside-full-back',
      outOfPossession: 'out-of-possession-holding-full-back',
    })
    expect(playedRoles(swappedBack, LEFT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-advanced-centre-back',
      outOfPossession: 'out-of-possession-covering-centre-back',
    })
  })

  it('gives the default role in each phase while a teammate has ended the back three, and the wide one when it returns', () => {
    const attacking = choose(backThree, RIGHT_CENTRE_BACK, 'in-possession-wide-centre-back')
    const wide = choose(defend(attacking), RIGHT_CENTRE_BACK, 'out-of-possession-wide-centre-back')

    const backTwo = move(wide, LEFT_BACK, at('DL'))
    const backThreeAgain = move(backTwo, LEFT_BACK, at('DC', 0))

    expect(playedRoles(backTwo, RIGHT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-centre-back',
      outOfPossession: 'out-of-possession-centre-back',
    })
    expect(playedRoles(backThreeAgain, RIGHT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-wide-centre-back',
      outOfPossession: 'out-of-possession-wide-centre-back',
    })
  })

  it.each([
    ['gives the default role when the old position does not allow the new one', 'in-possession-advanced-wing-back', 'in-possession-full-back'],
    ['keeps the new role when the old position allows it', 'in-possession-playmaking-wing-back', 'in-possession-playmaking-wing-back'],
  ])('after a move into space and a new role, moving back %s', (_, newRoleId, roleOnReturn) => {
    const chosen = choose(start, LEFT_BACK, 'in-possession-inside-full-back')
    const rechosen = choose(move(chosen, LEFT_BACK, at('WBL')), LEFT_BACK, newRoleId)

    const plan = move(rechosen, LEFT_BACK, at('DL'))

    expect(playedRoles(plan, LEFT_BACK).inPossession).toBe(roleOnReturn)
  })
})

describe('swapping the same two players again', () => {
  const before = chooseInBothPhases(start, LEFT_BACK, 'in-possession-inside-full-back', 'out-of-possession-holding-full-back')
  const swapped = move(before, LEFT_CENTRE_BACK, at('DL'))
  const leftBackRechosen = chooseInBothPhases(swapped, LEFT_BACK, 'in-possession-ball-playing-centre-back', 'out-of-possession-stopping-centre-back')
  const rechosen = chooseInBothPhases(leftBackRechosen, LEFT_CENTRE_BACK, 'in-possession-wing-back', 'out-of-possession-pressing-full-back')
  const swappedBack = move(rechosen, LEFT_BACK, at('DL'))

  it('gives both the roles they had before, whatever was chosen in between', () => {
    expect(playedRoles(swappedBack, LEFT_BACK)).toEqual({
      inPossession: 'in-possession-inside-full-back',
      outOfPossession: 'out-of-possession-holding-full-back',
    })
    expect(rolesOf(swappedBack, LEFT_CENTRE_BACK)).toEqual({ inPossession: null, outOfPossession: null })
  })

  it('gives both the roles from after the first swap the third time', () => {
    const swappedAgain = move(swappedBack, LEFT_CENTRE_BACK, at('DL'))

    expect(playedRoles(swappedAgain, LEFT_BACK)).toEqual({
      inPossession: 'in-possession-ball-playing-centre-back',
      outOfPossession: 'out-of-possession-stopping-centre-back',
    })
    expect(playedRoles(swappedAgain, LEFT_CENTRE_BACK)).toEqual({
      inPossession: 'in-possession-wing-back',
      outOfPossession: 'out-of-possession-pressing-full-back',
    })
  })

  it('treats a move back into space as a move, which forgets the swap and leaves the roles alone', () => {
    const plan = move(rechosen, LEFT_CENTRE_BACK, at('DC', 0))

    expect(listIdsAt(plan, 'myTeam', 'DL')).toEqual([])
    expect(rolesOf(plan, LEFT_BACK)).toEqual(rolesOf(rechosen, LEFT_BACK))
    expect(rolesOf(plan, LEFT_CENTRE_BACK)).toEqual(rolesOf(rechosen, LEFT_CENTRE_BACK))
    expect([swapPartnerOf(plan, LEFT_BACK), swapPartnerOf(plan, LEFT_CENTRE_BACK)]).toEqual([null, null])
  })

  it.each([
    ['one moves into space', LEFT_CENTRE_BACK, at('DM', 1), [null, null]],
    ['one is reordered in a position with room', LEFT_BACK, at('DC', 1), [null, null]],
    ['one swaps with someone else', LEFT_CENTRE_BACK, at('DR'), [null, RIGHT_BACK]],
    ['someone else swaps with one', STRIKER, at('DL'), [null, STRIKER]],
  ])('forgets the swap when %s', (_, playerId, position, partners) => {
    const plan = move(swapped, playerId, position)

    expect([swapPartnerOf(plan, LEFT_BACK), swapPartnerOf(plan, LEFT_CENTRE_BACK)]).toEqual(partners)
  })

  it('forgets both earlier swaps when a player from each swaps with the other', () => {
    const twoSwaps = move(swapped, LEFT_WINGER, at('AMR'))

    const plan = move(twoSwaps, LEFT_CENTRE_BACK, at('AML'))

    expect(swapPartnerOf(plan, LEFT_BACK)).toBeNull()
    expect(swapPartnerOf(plan, LEFT_WINGER)).toBeNull()
    expect(swapPartnerOf(plan, LEFT_CENTRE_BACK)).toBe(RIGHT_WINGER)
    expect(swapPartnerOf(plan, RIGHT_WINGER)).toBe(LEFT_CENTRE_BACK)
  })

  it.each<[string, (plan: FmModePlan) => FmModePlan]>([
    ['a teammate changes their order', (plan) => move(plan, STRIKER, at('DC', 0))],
    ['a role is chosen', (plan) => choose(plan, LEFT_BACK, 'in-possession-ball-playing-centre-back')],
    ['one is named', (plan) => namePlayer(plan, { playerId: LEFT_BACK, typedName: 'Sam' })],
    ['my team switches to defending', defend],
    ['the opponent is turned on', (plan) => setOpponent(plan, { isOpponentOn: true })],
    ['one is dropped where they stand in a full position', (plan) => move(plan, LEFT_CENTRE_BACK, at('DL'))],
    ['one is dropped where they stand in a position with room', (plan) => move(plan, LEFT_BACK, at('DC', 0))],
  ])('keeps the swap when %s', (_, change) => {
    const plan = change(swapped)

    expect(swapPartnerOf(plan, LEFT_BACK)).toBe(LEFT_CENTRE_BACK)
    expect(swapPartnerOf(plan, LEFT_CENTRE_BACK)).toBe(LEFT_BACK)
  })
})
