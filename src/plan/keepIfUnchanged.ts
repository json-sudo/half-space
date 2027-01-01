export function hasSameContents(first: unknown, second: unknown): boolean {
  if (first === second) return true
  if (typeof first !== 'object' || typeof second !== 'object' || first === null || second === null) return false

  const firstEntries = Object.entries(first)
  const secondValues = new Map<string, unknown>(Object.entries(second))

  return (
    firstEntries.length === secondValues.size &&
    firstEntries.every(([key, value]) => secondValues.has(key) && hasSameContents(value, secondValues.get(key)))
  )
}

export function keepIfUnchanged<Value>(previous: Value, next: Value): Value {
  return hasSameContents(previous, next) ? previous : next
}
