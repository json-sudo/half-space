import { afterEach, describe, expect, it, vi } from 'vitest'
import { countCharacters, shortenName, toPlayerName } from './playerName'

const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
const englandFlag = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}'
const accented = 'e\u0301'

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

  it('is kept in full when it is over 15 characters', () => {
    const longName = 'Bartholomew Featherstonehaugh-Montgomery'

    expect(toPlayerName(longName)).toBe(longName)
  })
})

describe('counting the characters of a name', () => {
  it.each([
    { kind: 'a joined emoji', character: family },
    { kind: 'a flag made of tags', character: englandFlag },
    { kind: 'a letter with a combining accent', character: accented },
  ])('counts $kind as one', ({ character }) => {
    expect(countCharacters(`a${character}b`)).toBe(3)
  })
})

describe('a name as it is shown on the pitch', () => {
  it.each(['Saka', 'Bruno Guimaraes'])('has all of %s, of 15 characters or fewer', (name) => {
    expect(shortenName(name)).toBe(name)
  })

  it('has the first 15 characters of a longer name and an ellipsis', () => {
    expect(shortenName('Alexander Oxlade-Chamberlain')).toBe('Alexander Oxlad…')
  })

  it('has no space before the ellipsis', () => {
    expect(shortenName('Trent Alexande Arnold')).toBe('Trent Alexande…')
  })

  it.each([
    { kind: 'a joined emoji', character: family },
    { kind: 'a flag made of tags', character: englandFlag },
    { kind: 'a letter with a combining accent', character: accented },
  ])('never splits $kind', ({ character }) => {
    const start = 'a'.repeat(14)

    expect(shortenName(`${start}${character}`)).toBe(`${start}${character}`)
    expect(shortenName(`${start}${character}bb`)).toBe(`${start}${character}…`)
  })
})

async function loadWithoutSegmenter() {
  vi.stubGlobal('Intl', {})
  vi.resetModules()

  return import('./playerName')
}

describe('in a browser with no Intl.Segmenter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('never cuts a single emoji in half', async () => {
    const { shortenName: shortenThere } = await loadWithoutSegmenter()
    const start = 'a'.repeat(14)

    expect(shortenThere(`${start}\u{1F600}bb`)).toBe(`${start}\u{1F600}…`)
  })
})
