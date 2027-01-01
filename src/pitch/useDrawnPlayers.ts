import { useCallback, useEffect, useState } from 'react'
import { drawFirst, followPlayers, forgetPlayer, type DrawnPlayer } from './followPlayers'
import type { PitchPlayer } from './Player'
import { TRANSITION_MILLISECONDS } from './transition'

export function useDrawnPlayers(players: readonly PitchPlayer[]) {
  const [state, setState] = useState(() => ({ players, drawnPlayers: drawFirst(players) }))
  if (state.players !== players) {
    setState({ players, drawnPlayers: followPlayers(state.drawnPlayers, players) })
  }

  const forget = useCallback((playerId: string) => {
    setState((current) => ({ ...current, drawnPlayers: forgetPlayer(current.drawnPlayers, playerId) }))
  }, [])

  return { drawnPlayers: state.drawnPlayers, forget }
}

export function useForgetOnceFaded({ id, presence }: DrawnPlayer, forget: (playerId: string) => void): void {
  useEffect(() => {
    if (presence !== 'leaving') return undefined

    const timer = setTimeout(() => forget(id), TRANSITION_MILLISECONDS)

    return () => clearTimeout(timer)
  }, [id, presence, forget])
}
