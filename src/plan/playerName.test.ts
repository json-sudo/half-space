import { describe, expect, it } from 'vitest'
import { toPlayerName } from './playerName'

describe('a typed name', () => {
  it('loses the spaces at both ends', () => {
    expect(toPlayerName('  Sam  ')).toBe('Sam')
  })

  it('keeps the spaces inside it', () => {
    expect(toPlayerName(' Sam van der Berg ')).toBe('Sam van der Berg')
  })

  it.each([
    ['nothing', ''],
    ['only spaces', '    '],
  ])('removes the name when it is %s', (_, typedName) => {
    expect(toPlayerName(typedName)).toBeNull()
  })

  it('is kept in full when it is over 20 characters', () => {
    const longName = 'Bartholomew Featherstonehaugh-Montgomery'

    expect(toPlayerName(longName)).toBe(longName)
  })
})
