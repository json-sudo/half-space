import { describe, expect, it } from 'vitest'
import { keepIfUnchanged } from './keepIfUnchanged'
import { deepFreeze } from './testHelpers'

type Plan = {
  isOpponentOn: boolean
  players: { name: string | null; coordinates: { x: number; y: number } | null }[]
}

const player = { name: null, coordinates: { x: 50, y: 50 } }
const previous: Plan = deepFreeze({ isOpponentOn: false, players: [player, { name: 'Sam', coordinates: null }] })

describe('keepIfUnchanged', () => {
  it('gives back the old value when the new one has the same contents', () => {
    const next = structuredClone(previous)

    expect(keepIfUnchanged(previous, next)).toBe(previous)
  })

  it.each<[string, Plan]>([
    ['a setting differs', { ...previous, isOpponentOn: true }],
    ['a nested number differs', { ...previous, players: [{ ...player, coordinates: { x: 50, y: 51 } }, ...previous.players.slice(1)] }],
    ['a value becomes null', { ...previous, players: [{ ...player, coordinates: null }, ...previous.players.slice(1)] }],
    ['a null gets a value', { ...previous, players: [{ ...player, name: 'Alex' }, ...previous.players.slice(1)] }],
    ['a list is shorter', { ...previous, players: previous.players.slice(0, 1) }],
    ['a list is longer', { ...previous, players: [...previous.players, player] }],
    ['a list is in another order', { ...previous, players: previous.players.toReversed() }],
  ])('gives back the new value when %s', (_, next) => {
    expect(keepIfUnchanged(previous, next)).toBe(next)
  })

  it('gives back the new value when the same number of keys have other names', () => {
    const next: Record<string, number> = { y: 1 }

    expect(keepIfUnchanged<Record<string, number>>({ x: 1 }, next)).toBe(next)
  })
})
