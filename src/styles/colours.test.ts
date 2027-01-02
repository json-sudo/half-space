import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const colours = readFileSync('src/styles/colours.scss', 'utf8')
const LEAST_CONTRAST = 3

function readColour(name: string): string {
  const colour = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(colours)?.[1]
  if (!colour) {
    throw new Error(`No colour is named ${name}`)
  }
  return colour
}

function findLuminance(colour: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const share = Number.parseInt(colour.slice(start, start + 2), 16) / 255

    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function findContrast(first: string, second: string): number {
  const [darker = 0, lighter = 0] = [first, second].map((name) => findLuminance(readColour(name))).toSorted((one, other) => one - other)

  return (lighter + 0.05) / (darker + 0.05)
}

it.each([
  { what: 'blue focus ring', colour: 'focus', background: 'ui' },
  { what: 'blue focus ring', colour: 'focus', background: 'ui2' },
  { what: 'blue focus ring', colour: 'focus', background: 'button' },
  { what: 'grey focus ring of a disabled control', colour: 'focus-disabled', background: 'ui' },
  { what: 'grey focus ring of a disabled control', colour: 'focus-disabled', background: 'ui2' },
  { what: 'border of a field', colour: 'muted', background: 'ui' },
])('the $what stands out from --$background behind it', ({ colour, background }) => {
  expect(findContrast(colour, background)).toBeGreaterThanOrEqual(LEAST_CONTRAST)
})

describe.each([
  { ring: 'focus ring', colour: 'pitch-focus', edge: 'pitch-focus-edge' },
  { ring: 'selected rim', colour: 'highlight', edge: 'ink' },
])('the $ring on the pitch', ({ colour, edge }) => {
  it('stands out from its outline', () => {
    expect(findContrast(colour, edge)).toBeGreaterThanOrEqual(LEAST_CONTRAST)
  })

  it.each(['pitch', 'pitch2'])('stands out from the %s grass, by its colour or its outline', (grass) => {
    expect(Math.max(findContrast(colour, grass), findContrast(edge, grass))).toBeGreaterThanOrEqual(LEAST_CONTRAST)
  })
})
