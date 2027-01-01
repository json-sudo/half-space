import { describe, expect, it } from 'vitest'
import { matchesSearch } from './matchesSearch'

describe('matchesSearch', () => {
  it.each([
    ['4-4-2', ''],
    ['4-4-2', '442'],
    ['4-4-2', '4-4-2'],
    ['4-4-2', '4-42'],
    ['4-4-2 diamond', '442 dia'],
    ['4-4-2 diamond', 'DIAMOND'],
    ['4-3-3 (2 DM)', '2 dm'],
  ])('finds %s when "%s" is typed', (name, typed) => {
    expect(matchesSearch(name, typed)).toBe(true)
  })

  it.each([
    ['4-4-2', '443'],
    ['4-4-2', 'diamond'],
    ['4-2-3-1', '321'],
  ])('does not find %s when "%s" is typed', (name, typed) => {
    expect(matchesSearch(name, typed)).toBe(false)
  })
})
