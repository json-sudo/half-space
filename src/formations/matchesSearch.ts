function toSearchable(text: string): string {
  return text.toLowerCase().replaceAll('-', '')
}

export function matchesSearch(name: string, typed: string): boolean {
  return toSearchable(name).includes(toSearchable(typed))
}
