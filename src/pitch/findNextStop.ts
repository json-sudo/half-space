export function findNextStop(stops: readonly string[], currentId: string, key: string): string | null {
  const currentIndex = stops.indexOf(currentId)
  const indexesByKey: Record<string, number> = {
    ArrowRight: currentIndex + 1,
    ArrowDown: currentIndex + 1,
    ArrowLeft: currentIndex - 1,
    ArrowUp: currentIndex - 1,
    Home: 0,
    End: stops.length - 1,
  }
  const nextIndex = indexesByKey[key]
  if (nextIndex === undefined) return null

  return stops.at(nextIndex % stops.length) ?? null
}
