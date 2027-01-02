import type { PitchPlayer } from './Player'

export type Presence = 'arriving' | 'staying' | 'leaving'
export type DrawnPlayer = PitchPlayer & { presence: Presence }

function sortIntoFixedOrder(players: readonly DrawnPlayer[]): DrawnPlayer[] {
  return players.toSorted((first, second) => first.id.localeCompare(second.id, 'en', { numeric: true }))
}

export function drawFirst(players: readonly PitchPlayer[]): DrawnPlayer[] {
  return sortIntoFixedOrder(players.map((player) => ({ ...player, presence: 'staying' })))
}

export function followPlayers(drawn: readonly DrawnPlayer[], players: readonly PitchPlayer[]): DrawnPlayer[] {
  const drawnIds = new Set(drawn.map(({ id }) => id))
  const ids = new Set(players.map(({ id }) => id))
  const present: DrawnPlayer[] = players.map((player) => ({ ...player, presence: drawnIds.has(player.id) ? 'staying' : 'arriving' }))
  const gone: DrawnPlayer[] = drawn.filter(({ id }) => !ids.has(id)).map((player) => ({ ...player, presence: 'leaving' }))

  return sortIntoFixedOrder([...present, ...gone])
}

export function forgetPlayer(drawn: readonly DrawnPlayer[], playerId: string): DrawnPlayer[] {
  return drawn.filter(({ id, presence }) => id !== playerId || presence !== 'leaving')
}
