import { describe, expect, it } from 'vitest'
import { findBestFit } from './bestFit'
import { deepFreeze } from './testHelpers'

describe('the best fit', () => {
  it('has the smallest total of squared distances, even when the closest pair is split', () => {
    const players = deepFreeze([
      { x: 50, y: 40 },
      { x: 50, y: 60 },
    ])
    const targetCoordinates = deepFreeze([
      { x: 50, y: 52 },
      { x: 50, y: 80 },
    ])

    expect(findBestFit(players, targetCoordinates)).toEqual([0, 1])
  })

  it('measures on a 105 x 68 pitch, where a step across is shorter than a step along', () => {
    const targetCoordinates = [
      { x: 50, y: 59 },
      { x: 62, y: 50 },
    ]

    expect(findBestFit([{ x: 50, y: 50 }], targetCoordinates)).toEqual([1])
  })

  it('gives the earlier players the earlier coordinates when two matches are equally good', () => {
    const players = [
      { x: 40, y: 50 },
      { x: 60, y: 50 },
    ]
    const targetCoordinates = [
      { x: 50, y: 40 },
      { x: 50, y: 60 },
    ]

    expect(findBestFit(players, targetCoordinates)).toEqual([0, 1])
    expect(findBestFit(players, targetCoordinates.toReversed())).toEqual([0, 1])
  })

  it('still treats two matches as equally good where squaring metres would round them apart', () => {
    const players = [
      { x: 30, y: 50 },
      { x: 73, y: 50 },
    ]
    const targetCoordinates = [
      { x: 51, y: 20 },
      { x: 51, y: 90 },
    ]

    expect(findBestFit(players, targetCoordinates)).toEqual([0, 1])
  })

  it('gives the coordinates to the earlier of two players who are equally near', () => {
    const players = [
      { x: 40, y: 50 },
      { x: 60, y: 50 },
    ]

    expect(findBestFit(players, [{ x: 50, y: 50 }])).toEqual([0, null])
  })

  it('leaves out the players who fit worst when there are more players than available coordinates', () => {
    const players = [
      { x: 50, y: 10 },
      { x: 50, y: 50 },
      { x: 50, y: 90 },
    ]
    const targetCoordinates = [
      { x: 50, y: 85 },
      { x: 50, y: 15 },
    ]

    expect(findBestFit(players, targetCoordinates)).toEqual([1, null, 0])
  })

  it('leaves coordinates unused when there are more coordinates than players', () => {
    const targetCoordinates = [
      { x: 50, y: 10 },
      { x: 50, y: 50 },
      { x: 50, y: 90 },
    ]

    expect(findBestFit([{ x: 50, y: 80 }], targetCoordinates)).toEqual([2])
  })

  it('matches nothing when there are no players', () => {
    expect(findBestFit([], [{ x: 50, y: 50 }])).toEqual([])
  })

  it('leaves every player out when there are no coordinates', () => {
    expect(findBestFit([{ x: 50, y: 50 }], [])).toEqual([null])
  })
})
