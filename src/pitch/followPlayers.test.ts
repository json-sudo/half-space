import { describe, expect, it } from 'vitest'
import { drawFirst, followPlayers, forgetPlayer, type DrawnPlayer } from './followPlayers'
import type { PitchPlayer } from './Player'

const saka: PitchPlayer = {
  id: 'saka',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'RW',
  name: 'Saka',
  spokenPosition: 'right winger',
  coordinates: { x: 85, y: 70 },
  zone: { strip: 'right', third: 'final' },
}
const rice: PitchPlayer = { ...saka, id: 'rice', label: 'DM', name: 'Rice', coordinates: { x: 50, y: 30 } }

function summarise(drawn: readonly DrawnPlayer[]) {
  return drawn.map(({ id, presence }) => `${id} ${presence}`)
}

describe('the first drawing', () => {
  it('has every player staying, so nobody fades in', () => {
    expect(summarise(drawFirst([saka, rice]))).toEqual(['rice staying', 'saka staying'])
  })
})

describe('the order players are drawn in', () => {
  it('follows their numbers, which is the order a screen reader swipes through them', () => {
    const ids = ['opponent-starter-1', 'my-team-starter-10', 'my-team-starter-2', 'my-team-goalkeeper', 'my-team-starter-1']

    expect(drawFirst(ids.map((id) => ({ ...saka, id }))).map(({ id }) => id)).toEqual([
      'my-team-goalkeeper',
      'my-team-starter-1',
      'my-team-starter-2',
      'my-team-starter-10',
      'opponent-starter-1',
    ])
  })
})

describe('following the players', () => {
  it('draws them in the same order however the list is ordered, so no transition is cut off', () => {
    const drawn = drawFirst([saka, rice])

    expect(followPlayers(drawn, [rice, saka])).toEqual(followPlayers(drawn, [saka, rice]))
    expect(summarise(followPlayers(drawn, [rice, saka]))).toEqual(['rice staying', 'saka staying'])
  })

  it('takes the newest details of a player who stays', () => {
    const moved = { ...saka, coordinates: { x: 10, y: 20 } }

    expect(followPlayers(drawFirst([saka]), [moved])).toEqual([{ ...moved, presence: 'staying' }])
  })

  it('has a new player arriving, and only until the next change', () => {
    const arrived = followPlayers(drawFirst([saka]), [saka, rice])

    expect(summarise(arrived)).toEqual(['rice arriving', 'saka staying'])
    expect(summarise(followPlayers(arrived, [saka, rice]))).toEqual(['rice staying', 'saka staying'])
  })

  it('keeps a player who is gone as leaving, where they were last drawn', () => {
    const drawn = followPlayers(drawFirst([saka, rice]), [rice])

    expect(drawn[1]).toEqual({ ...saka, presence: 'leaving' })
    expect(summarise(followPlayers(drawn, [rice]))).toEqual(['rice staying', 'saka leaving'])
  })

  it('has a player who comes back before they are forgotten staying', () => {
    const leaving = followPlayers(drawFirst([saka]), [])

    expect(summarise(followPlayers(leaving, [saka]))).toEqual(['saka staying'])
  })
})

describe('forgetting a player', () => {
  it('removes them once they have left', () => {
    const drawn = followPlayers(drawFirst([saka, rice]), [rice])

    expect(summarise(forgetPlayer(drawn, 'saka'))).toEqual(['rice staying'])
  })

  it('keeps them if they have come back', () => {
    expect(summarise(forgetPlayer(drawFirst([saka]), 'saka'))).toEqual(['saka staying'])
  })
})
