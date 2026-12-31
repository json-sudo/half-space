import { describe, expect, it } from 'vitest'
import { getFormationsForMode } from '../../formations/formationsForMode'
import type { PitchCoordinates } from '../../formations/startingCoordinates'
import { deepFreeze } from '../testHelpers'
import { chooseFormation } from './formationChanges'
import type { TeamId } from '../teamId'
import type { NormalModePlan, NormalModePlayer, NormalModeTeam } from './normalModePlan'
import { getPlayersOnPitch } from './normalModePlanQueries'
import { movePlayer, namePlayer, takePlayerOff } from './playerChanges'
import { switchAttackingTeam } from './switchAttackingTeam'
import { findPlayer, newPlan, withPlayerAt } from './testHelpers'

const teamIds = ['myTeam', 'opponent'] as const

function choose(plan: NormalModePlan, teamId: TeamId, formationId: string): NormalModePlan {
  return chooseFormation(plan, { teamId, formationId })
}

function switchAttack(plan: NormalModePlan): NormalModePlan {
  return switchAttackingTeam(deepFreeze(plan))
}

function toText({ x, y }: PitchCoordinates): string {
  return `${x},${y}`
}

function listSpots(players: readonly NormalModePlayer[]): string[] {
  return players.flatMap(({ coordinates }) => (coordinates ? [toText(coordinates)] : [])).toSorted()
}

function listLabelledSpots({ goalkeeper, starters }: NormalModeTeam): string[] {
  return [goalkeeper, ...starters].map(({ position, coordinates }) => `${position?.position} ${coordinates?.x},${coordinates?.y}`).toSorted()
}

// Hand-built teams stand in two columns, far from every formation so that nobody has to make room
function buildByHand(plan: NormalModePlan, teamId: TeamId, { left, right }: { left: number; right: number }): NormalModePlan {
  return plan[teamId].starters.reduce((building, { id }, playerIndex) => {
    const coordinates = { x: playerIndex < 5 ? left : right, y: 20 + 15 * (playerIndex % 5) }

    return movePlayer(building, { playerId: id, coordinates })
  }, plan)
}

function planWithMyTeamAlone(): NormalModePlan {
  const chosen = choose(newPlan({ hasGoalkeepers: true, isOpponentOn: false, numberOfSubs: 9, ball: { x: 10, y: 20 } }), 'myTeam', '4-4-2')
  const withSubs = movePlayer(movePlayer(chosen, { playerId: 'my-team-sub-1', coordinates: { x: 5, y: 10 } }), {
    playerId: 'my-team-sub-12',
    coordinates: { x: 6, y: 20 },
  })
  const named = namePlayer(withSubs, { playerId: 'my-team-starter-1', typedName: 'Sam' })

  return withPlayerAt(named, 'opponent-starter-1', { x: 30, y: 40 }, true)
}

describe('switching the attacking team with one team or nobody on the pitch', () => {
  it('changes ends, keeping the shape, names, labels and formation', () => {
    const before = planWithMyTeamAlone()

    const plan = switchAttack(before)

    expect(plan.attackingTeam).toBe('opponent')
    expect(plan.myTeam.formationId).toBe('4-4-2')
    expect(findPlayer(plan, 'my-team-starter-1')).toEqual({ ...findPlayer(before, 'my-team-starter-1'), coordinates: { x: 83, y: 69 } })
    expect(findPlayer(plan, 'my-team-goalkeeper')?.coordinates).toEqual({ x: 50, y: 91 })
    expect(plan.ball).toEqual({ x: 10, y: 20 })
  })

  it('turns round hidden subs and a switched-off opponent too', () => {
    const plan = switchAttack(planWithMyTeamAlone())

    expect(findPlayer(plan, 'my-team-sub-1')?.coordinates).toEqual({ x: 95, y: 90 })
    expect(findPlayer(plan, 'my-team-sub-12')?.coordinates).toEqual({ x: 94, y: 80 })
    expect(findPlayer(plan, 'opponent-starter-1')).toMatchObject({ coordinates: { x: 70, y: 60 }, isMovedByUser: true })
  })

  it('changes ends when the opponent is the team on their own', () => {
    const plan = switchAttack(choose(newPlan(), 'opponent', '4-4-2'))

    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates).toEqual({ x: 17, y: 31 })
  })

  it('changes only the attacking team when nobody is on the pitch', () => {
    const before = newPlan()

    expect(switchAttack(before)).toEqual({ ...before, attackingTeam: 'opponent' })
  })

  it('leaves opponents on the same spot, as overlap prevention does not run', () => {
    const withMine = withPlayerAt(newPlan({ isOpponentOn: false }), 'my-team-starter-1', { x: 50, y: 50 })

    const plan = switchAttack(withPlayerAt(withMine, 'opponent-starter-1', { x: 50, y: 50 }))

    expect(findPlayer(plan, 'my-team-starter-1')?.coordinates).toEqual({ x: 50, y: 50 })
    expect(findPlayer(plan, 'opponent-starter-1')?.coordinates).toEqual({ x: 50, y: 50 })
  })
})

function planWithOnlyMyTeamChosen(): NormalModePlan {
  return choose(newPlan({ hasGoalkeepers: true, numberOfSubs: 9 }), 'myTeam', '4-4-2')
}

describe('switching the attacking team when a team is not full', () => {
  it.each(['opponent-starter-1', 'opponent-goalkeeper'])('changes nothing when only %s of the other team is on the pitch', (playerId) => {
    const before = deepFreeze(withPlayerAt(planWithOnlyMyTeamChosen(), playerId, { x: 30, y: 40 }))

    expect(switchAttackingTeam(before)).toBe(before)
  })

  it('changes nothing when my team has only a sub on the pitch', () => {
    const opponentOnly = choose(newPlan({ numberOfSubs: 9 }), 'opponent', '4-4-2')
    const before = deepFreeze(withPlayerAt(opponentOnly, 'my-team-sub-1', { x: 30, y: 40 }))

    expect(switchAttackingTeam(before)).toBe(before)
  })
})

describe('a swap with nobody dragged', () => {
  const formationIds = getFormationsForMode('normal').map(({ id }) => id)
  const matchups = formationIds.flatMap((myId) =>
    formationIds.map((opponentId) => ({
      name: `${myId} against ${opponentId}`,
      plan: choose(choose(newPlan({ hasGoalkeepers: true }), 'myTeam', myId), 'opponent', opponentId),
    })),
  )

  it('moves no spot and changes only the team in it', () => {
    for (const { name, plan } of matchups) {
      const swapped = switchAttack(plan)

      expect(listLabelledSpots(swapped.opponent), name).toEqual(listLabelledSpots(plan.myTeam))
      expect(listLabelledSpots(swapped.myTeam), name).toEqual(listLabelledSpots(plan.opponent))
    }
  })

  it('puts both formations back when swapped twice', () => {
    for (const { name, plan } of matchups) {
      const twice = switchAttack(switchAttack(plan))

      for (const teamId of teamIds) {
        expect(twice[teamId].formationId, name).toBe(plan[teamId].formationId)
        expect(listLabelledSpots(twice[teamId]), name).toEqual(listLabelledSpots(plan[teamId]))
      }
    }
  })
})

describe('a swap', () => {
  const myColumns = { left: 4, right: 96 }

  function planWith(isMyTeamByHand: boolean, isOpponentByHand: boolean): NormalModePlan {
    const withMyTeam = isMyTeamByHand ? buildByHand(newPlan(), 'myTeam', myColumns) : choose(newPlan(), 'myTeam', '4-4-2')
    if (isOpponentByHand) {
      const columns = isMyTeamByHand ? { left: 27, right: 73 } : myColumns

      return buildByHand(withMyTeam, 'opponent', columns)
    }

    return choose(withMyTeam, 'opponent', '4-3-3')
  }

  it.each([
    ['two teams with formations', false, false],
    ['my team built by hand', true, false],
    ['the opponent built by hand', false, true],
    ['two teams built by hand', true, true],
  ])('between %s forgets dragged spots and keeps hand-built ones', (_, isMyTeamByHand, isOpponentByHand) => {
    const chosen = planWith(isMyTeamByHand, isOpponentByHand)
    const withMineDragged = isMyTeamByHand ? chosen : movePlayer(chosen, { playerId: 'my-team-starter-3', coordinates: { x: 50, y: 50 } })
    const before = isOpponentByHand ? withMineDragged : movePlayer(withMineDragged, { playerId: 'opponent-starter-3', coordinates: { x: 50, y: 60 } })

    const plan = switchAttack(before)

    expect(plan.myTeam.formationId).toBe(before.opponent.formationId)
    expect(plan.opponent.formationId).toBe(before.myTeam.formationId)
    expect(listSpots(plan.myTeam.starters)).toEqual(listSpots(chosen.opponent.starters))
    expect(listSpots(plan.opponent.starters)).toEqual(listSpots(chosen.myTeam.starters))
    expect(plan.myTeam.starters.every(({ position }) => (position === null) === isOpponentByHand)).toBe(true)
    expect(plan.myTeam.starters.every(({ isMovedByUser }) => !isMovedByUser)).toBe(true)
  })

  it('keeps hand-built spots exactly, even ones that turning twice would change', () => {
    const before = choose(buildByHand(newPlan(), 'myTeam', { left: 4.3, right: 95.3 }), 'opponent', '4-4-2')

    const plan = switchAttack(before)

    expect(listSpots(plan.opponent.starters)).toEqual(listSpots(before.myTeam.starters))
  })

  it('keeps each player on their own left or right', () => {
    const before = planWith(true, true)

    const plan = switchAttack(before)

    // My team now defends, so its own left is on the right of the stored coordinates
    expect(findPlayer(before, 'my-team-starter-1')?.coordinates).toEqual({ x: 4, y: 20 })
    expect(findPlayer(plan, 'my-team-starter-1')?.coordinates?.x).toBe(73)
    expect(findPlayer(plan, 'my-team-starter-6')?.coordinates?.x).toBe(27)
  })

  it('keeps a player in their position and takes their name with them', () => {
    const chosen = choose(choose(newPlan(), 'myTeam', '4-4-2'), 'opponent', '4-4-2')

    const plan = switchAttack(namePlayer(chosen, { playerId: 'my-team-starter-1', typedName: 'Sam' }))

    expect(findPlayer(plan, 'my-team-starter-1')).toMatchObject({ name: 'Sam', position: { position: 'DL', indexFromLeft: 0 } })
  })

  it('sends subs to the bench, including hidden ones, and leaves the ball', () => {
    const chosen = choose(choose(newPlan({ numberOfSubs: 9, ball: { x: 10, y: 20 } }), 'myTeam', '4-4-2'), 'opponent', '4-3-3')
    const withSubs = withPlayerAt(withPlayerAt(chosen, 'my-team-sub-1', { x: 5, y: 5 }), 'my-team-sub-12', { x: 6, y: 6 })

    const plan = switchAttack(withSubs)

    expect(listSpots(plan.myTeam.subs)).toEqual([])
    expect(plan.ball).toEqual({ x: 10, y: 20 })
  })

  it('makes room between opponents on hand-built spots', () => {
    const built = planWith(true, true)
    const stacked = movePlayer(built, { playerId: 'opponent-starter-1', coordinates: { x: 4, y: 20 } })

    const plan = switchAttack(stacked)
    const { myTeam, opponent } = getPlayersOnPitch(plan)
    const spots = new Set(myTeam.map(({ coordinates }) => toText(coordinates)))

    expect(opponent.filter(({ coordinates }) => spots.has(toText(coordinates)))).toEqual([])
  })
})

describe('the goalkeepers in a swap', () => {
  const emptyPlan = newPlan({ hasGoalkeepers: true })

  function planAgainstHandBuilt(): NormalModePlan {
    const withMine = choose(emptyPlan, 'myTeam', '4-4-2')

    return withPlayerAt(buildByHand(withMine, 'opponent', { left: 4, right: 96 }), 'opponent-goalkeeper', { x: 30, y: 93 }, true)
  }

  it('go in their new goals when both teams have a formation', () => {
    const before = choose(choose(emptyPlan, 'myTeam', '4-4-2'), 'opponent', '4-3-3')

    const plan = switchAttack(movePlayer(before, { playerId: 'my-team-goalkeeper', coordinates: { x: 20, y: 30 } }))

    expect(plan.myTeam.goalkeeper).toMatchObject({ coordinates: { x: 50, y: 91 }, position: { position: 'GK' }, isMovedByUser: false })
    expect(plan.opponent.goalkeeper).toMatchObject({ coordinates: { x: 50, y: 9 }, position: { position: 'GK' } })
  })

  it('take over the exact spot of the goalkeeper of a team built by hand', () => {
    const plan = switchAttack(planAgainstHandBuilt())

    expect(plan.myTeam.goalkeeper).toMatchObject({ coordinates: { x: 30, y: 93 }, position: null })
    expect(plan.opponent.goalkeeper).toMatchObject({ coordinates: { x: 50, y: 9 }, position: { position: 'GK' } })
  })

  it('go in goal when the team built by hand has no goalkeeper on the pitch', () => {
    const plan = switchAttack(takePlayerOff(planAgainstHandBuilt(), { playerId: 'opponent-goalkeeper' }))

    expect(plan.myTeam.goalkeeper).toMatchObject({ coordinates: { x: 50, y: 91 }, position: null })
    expect(plan.opponent.goalkeeper.coordinates).toBeNull()
  })

  it('stay on the bench when they were taken off, without stopping the swap', () => {
    const plan = switchAttack(takePlayerOff(planAgainstHandBuilt(), { playerId: 'my-team-goalkeeper' }))

    expect(plan.attackingTeam).toBe('opponent')
    expect(plan.myTeam.goalkeeper.coordinates).toBeNull()
  })
})
