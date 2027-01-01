import { positions } from './data'
import type { Mode } from './formationsForMode'
import { countPlayersSharingPosition, type PlayerPosition } from './playerPositions'

type Side = 'left' | 'right'

const SIDE_LETTERS: Record<Side, string> = { left: 'L', right: 'R' }

function findSide(teamPositions: readonly PlayerPosition[], player: PlayerPosition, mode: Mode): Side | null {
  if (mode === 'normal') return null

  const numOfPlayersInPosition = countPlayersSharingPosition(teamPositions, player)
  if (numOfPlayersInPosition === 1) return null
  if (player.indexFromLeft === 0) return 'left'

  return player.indexFromLeft === numOfPlayersInPosition - 1 ? 'right' : null
}

export function getPositionLabel(teamPositions: readonly PlayerPosition[], player: PlayerPosition, mode: Mode): string {
  const side = findSide(teamPositions, player, mode)
  const label = positions[player.position].labels[mode]

  return side ? `${label}${SIDE_LETTERS[side]}` : label
}

export function getSpokenPosition(teamPositions: readonly PlayerPosition[], player: PlayerPosition, mode: Mode): string {
  const side = findSide(teamPositions, player, mode)
  const { spokenName } = positions[player.position]

  return side ? `${side} ${spokenName}` : spokenName
}
