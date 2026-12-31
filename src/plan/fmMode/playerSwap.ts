import type { FmModePlayer, FmModeTeam } from './fmModePlan'

export function forgetSwaps(team: FmModeTeam, movedPlayers: readonly FmModePlayer[]): FmModeTeam {
  const forgettingIds = new Set(movedPlayers.flatMap(({ id, lastSwap }) => (lastSwap ? [id, lastSwap.otherPlayerId] : [id])))

  return { ...team, players: team.players.map((player) => (forgettingIds.has(player.id) ? { ...player, lastSwap: null } : player)) }
}

function afterSwappingWith(player: FmModePlayer, otherPlayer: FmModePlayer): FmModePlayer {
  const restoredRoleIds = player.lastSwap?.otherPlayerId === otherPlayer.id ? player.lastSwap.chosenRoleIdsBefore : player.chosenRoleIds

  return {
    ...player,
    position: otherPlayer.position,
    chosenRoleIds: restoredRoleIds,
    lastSwap: { otherPlayerId: otherPlayer.id, chosenRoleIdsBefore: player.chosenRoleIds },
  }
}

export function swapPlayers(team: FmModeTeam, first: FmModePlayer, second: FmModePlayer): FmModeTeam {
  const swapped = new Map([
    [first.id, afterSwappingWith(first, second)],
    [second.id, afterSwappingWith(second, first)],
  ])
  const forgotten = forgetSwaps(team, [first, second])

  return { ...forgotten, players: forgotten.players.map((player) => swapped.get(player.id) ?? player) }
}
