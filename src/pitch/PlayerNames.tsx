import { useRef } from 'react'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import type { DrawnPlayer } from './followPlayers'
import { listNameSpots } from './listNameSpots'
import type { Move } from './moveReducer'
import { PlayerName } from './PlayerName'
import { useNameWidths } from './useNameWidths'

type Props = {
  players: readonly DrawnPlayer[]
  visitingOrder: readonly string[]
  ball: PitchCoordinates | null
  move: Move | null
  getTextId: (playerId: string) => string
}

export function PlayerNames({ players, visitingOrder, ball, move, getTextId }: Props) {
  const namesRef = useRef<SVGGElement>(null)
  const widths = useNameWidths(namesRef)
  const spots = listNameSpots({ players, visitingOrder, ball, move, widths })

  return (
    <g ref={namesRef}>
      {players.map(
        (player) =>
          player.name && (
            <PlayerName
              key={player.id}
              textId={getTextId(player.id)}
              player={player}
              name={player.name}
              width={widths[player.id] ?? 0}
              spots={spots.get(player.id)}
              isMoving={player.id === move?.id}
            />
          ),
      )}
    </g>
  )
}
