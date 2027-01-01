import { afterEach, describe, expect, it, vi } from 'vitest'
import { toNameLines } from './toNameLines'

const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
const englandFlag = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}'

describe('the lines a name is written on', () => {
  it.each(['Saka', 'Bukayo Saka', 'Declan Rice JR'])('keeps %s, of 14 characters or fewer, on one line', (name) => {
    expect(toNameLines(name)).toEqual([name])
  })

  it('wraps a name over 14 characters', () => {
    expect(toNameLines('Declan Rice Jnr')).toEqual(['Declan', 'Rice Jnr'])
  })

  it.each([
    { name: 'Kevin de Bruyne', lines: ['Kevin de', 'Bruyne'] },
    { name: 'Trent Alexander-Arnold', lines: ['Trent', 'Alexander-Arno…'] },
    { name: 'Virgil van Dijk Jr', lines: ['Virgil van', 'Dijk Jr'] },
  ])('wraps $name at the space that makes the lines closest in length', ({ name, lines }) => {
    expect(toNameLines(name)).toEqual(lines)
  })

  it('makes the bottom line the longer one when two spaces are equally good', () => {
    expect(toNameLines('Aaaaa bbb ccccc')).toEqual(['Aaaaa', 'bbb ccccc'])
  })

  it('keeps a long name with no space on one line', () => {
    expect(toNameLines('Papastathopoulos')).toEqual(['Papastathopoulos'])
  })

  it('shows 20 characters in full', () => {
    expect(toNameLines('Abcdefghijklmnopqrst')).toEqual(['Abcdefghijklmnopqrst'])
  })

  it('shows the first 20 characters of a longer name and an ellipsis', () => {
    expect(toNameLines('Abcdefghijklmnopqrstu')).toEqual(['Abcdefghijklmnopqrst…'])
  })

  it('puts no space before the ellipsis, so it is never left on a line of its own', () => {
    expect(toNameLines('Abcdefghijklmnopqrs tuv')).toEqual(['Abcdefghijklmnopqrs…'])
  })

  it.each([
    { kind: 'a joined emoji', character: family },
    { kind: 'a flag made of tags', character: englandFlag },
    { kind: 'a letter with a combining accent', character: 'e\u0301' },
  ])('counts $kind as one character and never splits it', ({ character }) => {
    const start = 'a'.repeat(19)

    expect(toNameLines(`${start}${character}`)).toEqual([`${start}${character}`])
    expect(toNameLines(`${start}${character}bb`)).toEqual([`${start}${character}…`])
  })

  it('counts whole characters when it decides whether to wrap', () => {
    const name = `${family.repeat(7)} ${family.repeat(6)}`

    expect(toNameLines(name)).toEqual([name])
  })

  it('treats several spaces together as one place to wrap', () => {
    expect(toNameLines('Gabriel   Magalhaes')).toEqual(['Gabriel', 'Magalhaes'])
  })
})

async function loadWithoutSegmenter() {
  vi.stubGlobal('Intl', {})
  vi.resetModules()

  return (await import('./toNameLines')).toNameLines
}

describe('in a browser with no Intl.Segmenter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('still shortens and wraps a name', async () => {
    const toNameLinesThere = await loadWithoutSegmenter()

    expect(toNameLinesThere('Trent Alexander-Arnold')).toEqual(['Trent', 'Alexander-Arno…'])
  })

  it('never cuts a single emoji in half', async () => {
    const toNameLinesThere = await loadWithoutSegmenter()
    const start = 'a'.repeat(19)

    expect(toNameLinesThere(`${start}\u{1F600}bb`)).toEqual([`${start}\u{1F600}…`])
  })
})
