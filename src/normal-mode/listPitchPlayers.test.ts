import { describe, expect, it } from 'vitest'
import { chooseFormation } from '../plan/normalMode/formationChanges'
import type { NormalModePlan } from '../plan/normalMode/normalModePlan'
import { namePlayer } from '../plan/normalMode/playerChanges'
import { newPlan, withPlayerAt } from '../plan/normalMode/testHelpers'
import { listPitchPlayers } from './listPitchPlayers'

const spot = { x: 30, y: 60 }

function inFormation(plan: NormalModePlan, teamId: 'myTeam' | 'opponent' = 'myTeam'): NormalModePlan {
  return chooseFormation(plan, { teamId, formationId: '4-3-3' })
}

function listLabels(plan: NormalModePlan): string[] {
  return listPitchPlayers(plan).map(({ label }) => label)
}

describe('the players Normal mode puts on the pitch', () => {
  it('has nobody on an empty pitch', () => {
    expect(listPitchPlayers(newPlan())).toEqual([])
  })

  it('gives each player the everyday label of their position, goalkeeper first', () => {
    const plan = inFormation(newPlan({ hasGoalkeepers: true }))

    expect(listLabels(plan)).toEqual(['GK', 'FB', 'CB', 'CB', 'FB', 'DM', 'CM', 'CM', 'LW', 'RW', 'ST'])
    expect(listPitchPlayers(plan).map(({ isGoalkeeper }) => isGoalkeeper)).toEqual([true, ...Array<boolean>(10).fill(false)])
  })

  it('lists both teams', () => {
    const plan = inFormation(inFormation(newPlan()), 'opponent')

    const teams = listPitchPlayers(plan).map(({ team }) => team)

    expect(teams).toEqual([...Array<string>(10).fill('myTeam'), ...Array<string>(10).fill('opponent')])
  })

  it('leaves out a switched off opponent', () => {
    const plan = { ...inFormation(newPlan(), 'opponent'), isOpponentOn: false }

    expect(listPitchPlayers(plan)).toEqual([])
  })

  it('has each player where the plan has them', () => {
    const plan = withPlayerAt(newPlan(), 'my-team-starter-1', spot)

    expect(listPitchPlayers(plan)).toEqual([
      {
        id: 'my-team-starter-1',
        team: 'myTeam',
        isGoalkeeper: false,
        label: '',
        name: null,
        spokenPosition: null,
        coordinates: spot,
        zone: { strip: 'leftHalfSpace', third: 'middle' },
      },
    ])
  })

  it('gives the zone from my side when the opponent attacks', () => {
    const plan = { ...withPlayerAt(newPlan(), 'my-team-starter-1', spot), attackingTeam: 'opponent' as const }

    expect(listPitchPlayers(plan)).toMatchObject([{ zone: { strip: 'rightHalfSpace', third: 'middle' } }])
  })

  it('says each position in full, with no sides', () => {
    const positions = listPitchPlayers(inFormation(newPlan())).map(({ spokenPosition }) => spokenPosition)

    expect(positions.slice(0, 3)).toEqual(['left back', 'centre back', 'centre back'])
  })

  it('keeps the labels of a formation beside a player dragged on from the bench', () => {
    const withGoalkeepers = { ...inFormation(newPlan()), hasGoalkeepers: true }
    const plan = withPlayerAt(withGoalkeepers, 'my-team-goalkeeper', spot)

    expect(listLabels(plan)).toEqual(['', 'FB', 'CB', 'CB', 'FB', 'DM', 'CM', 'CM', 'LW', 'RW', 'ST'])
  })

  it('gives each player the name the plan has', () => {
    const onPitch = withPlayerAt(newPlan(), 'my-team-starter-1', spot)
    const plan = namePlayer(onPitch, { playerId: 'my-team-starter-1', typedName: 'Saka' })

    expect(listPitchPlayers(plan)).toMatchObject([{ name: 'Saka' }])
  })

  it('names subs by their number', () => {
    const plan = withPlayerAt(newPlan({ numberOfSubs: 9 }), 'my-team-sub-2', spot)

    expect(listPitchPlayers(plan)).toMatchObject([{ label: 'S2', isGoalkeeper: false }])
  })

  it.each([
    { hasSubGoalkeeper: true, isGoalkeeper: true },
    { hasSubGoalkeeper: false, isGoalkeeper: false },
  ])('draws S1 as a goalkeeper: $isGoalkeeper, when the sub goalkeeper is on: $hasSubGoalkeeper', ({ hasSubGoalkeeper, isGoalkeeper }) => {
    const plan = withPlayerAt(newPlan({ numberOfSubs: 9, hasSubGoalkeeper }), 'my-team-sub-1', spot)

    expect(listPitchPlayers(plan)).toMatchObject([{ label: 'S1', isGoalkeeper }])
  })
})
