export const MOST_NAME_CHARACTERS = 15

// Firefox before 125 has no Segmenter, and using it without looking leaves the whole site blank
const graphemeSplitter = 'Segmenter' in Intl ? new Intl.Segmenter() : null

export function listCharacters(text: string): string[] {
  if (!graphemeSplitter) return Array.from(text)

  return Array.from(graphemeSplitter.segment(text), ({ segment }) => segment)
}

export function countCharacters(text: string): number {
  return listCharacters(text).length
}

export function takeCharacters(text: string, count: number): string {
  return listCharacters(text).slice(0, count).join('')
}

export function toPlayerName(typedName: string): string | null {
  return typedName.trim() || null
}

export function shortenName(name: string): string {
  if (countCharacters(name) <= MOST_NAME_CHARACTERS) return name

  return `${takeCharacters(name, MOST_NAME_CHARACTERS).trimEnd()}…`
}
