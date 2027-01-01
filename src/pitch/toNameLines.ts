const MOST_CHARACTERS_SHOWN = 20
const MOST_CHARACTERS_ON_ONE_LINE = 14

// Firefox before 125 has no Segmenter, and using it without looking leaves the whole site blank
const graphemeSplitter = 'Segmenter' in Intl ? new Intl.Segmenter() : null

function listCharacters(text: string): string[] {
  if (!graphemeSplitter) return Array.from(text)

  return Array.from(graphemeSplitter.segment(text), ({ segment }) => segment)
}

function shorten(name: string): string {
  const characters = listCharacters(name)
  if (characters.length <= MOST_CHARACTERS_SHOWN) return name

  return `${characters.slice(0, MOST_CHARACTERS_SHOWN).join('').trimEnd()}…`
}

function getDifferenceInLength([top, bottom]: readonly [string, string]): number {
  return Math.abs(listCharacters(top).length - listCharacters(bottom).length)
}

function listWaysToWrap(text: string): [string, string][] {
  const words = text.split(/\s+/)

  return words.slice(1).map((_, wordIndex) => [words.slice(0, wordIndex + 1).join(' '), words.slice(wordIndex + 1).join(' ')])
}

export function toNameLines(name: string): string[] {
  const shown = shorten(name)
  if (listCharacters(shown).length <= MOST_CHARACTERS_ON_ONE_LINE) return [shown]

  const [mostEven] = listWaysToWrap(shown).toSorted((first, second) => getDifferenceInLength(first) - getDifferenceInLength(second))

  return mostEven ?? [shown]
}
