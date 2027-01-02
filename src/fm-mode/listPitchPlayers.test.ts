import { describe, expect, it } from 'vitest'
import { createFmModePlan } from '../plan/fmMode/fmModePlan'
import { namePlayer } from '../plan/fmMode/fmModePlayerChanges'
import { listPitchPlayers } from './listPitchPlayers'

const players = listPitchPlayers(createFmModePlan())

describe('the players FM mode puts on the pitch', () => {
  it('has my 4-3-3, with FM labels', () => {
    expect(players.map(({ label }) => label)).toEqual(['GK', 'DL', 'DCL', 'DCR', 'DR', 'DM', 'MCL', 'MCR', 'AML', 'AMR', 'ST'])
    expect(players.map(({ team }) => team)).toEqual(Array<string>(11).fill('myTeam'))
  })

  it('gives each player the name the plan has', () => {
    const plan = createFmModePlan()
    const playerId = plan.myTeam.players[0]?.id ?? ''

    const named = listPitchPlayers(namePlayer(plan, { playerId, typedName: 'Raya' }))

    expect(named.map(({ name }) => name)).toEqual(['Raya', ...Array<null>(10).fill(null)])
  })

  it('says each position in full, with the side where players share a central one', () => {
    expect(players.slice(0, 5).map(({ spokenPosition }) => spokenPosition)).toEqual([
      'goalkeeper',
      'left back',
      'left centre back',
      'right centre back',
      'right back',
    ])
  })

  it('gives the zone each player is in', () => {
    expect(players[0]?.zone).toEqual({ strip: 'centre', third: 'defensive' })
    expect(players.at(-1)?.zone).toEqual({ strip: 'centre', third: 'final' })
  })

  it('marks only the goalkeeper as one', () => {
    expect(players.filter(({ isGoalkeeper }) => isGoalkeeper).map(({ label }) => label)).toEqual(['GK'])
  })

  it('has my team facing up, with the goalkeeper nearest my goal', () => {
    const [goalkeeper, ...outfield] = players

    expect(goalkeeper?.coordinates).toEqual({ x: 50, y: 9 })
    expect(outfield.every(({ coordinates }) => coordinates.y > 9)).toBe(true)
  })
})
