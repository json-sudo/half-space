import type { PitchCoordinates } from '../formations/startingCoordinates'
import { BALL_ID } from './Ball'
import type { DrawnPlayer } from './followPlayers'
import type { Move } from './moveReducer'
import { placeNames, type NameSpot } from './placeNames'
import { PLAYER_SHARE_OF_PITCH_WIDTH } from './shapeSizes'

export type NameSpots = { mobile: NameSpot; desktop: NameSpot }

type Props = {
  players: readonly DrawnPlayer[]
  visitingOrder: readonly string[]
  ball: PitchCoordinates | null
  move: Move | null
  widths: Readonly<Record<string, number>>
}

export function listNameSpots({ players, visitingOrder, ball, move, widths }: Props): ReadonlyMap<string, NameSpots> {
  const present = players.filter(({ presence }) => presence !== 'leaving')
  const getTurn = ({ id }: DrawnPlayer) => {
    const turn = visitingOrder.indexOf(id)

    return turn === -1 ? visitingOrder.length : turn
  }
  const names = present
    .filter(({ name }) => name)
    .toSorted((first, second) => getTurn(first) - getTurn(second))
    .map(({ id }) => ({ id, width: widths[id] ?? 0 }))
  const sceneAsTheMoveBegan = {
    players: present.map((player) => (player.id === move?.id ? { ...player, coordinates: move.from } : player)),
    names,
    ball: move?.id === BALL_ID ? move.from : ball,
    ...(move && { movedSince: { id: move.id, coordinates: move.to, hasArrows: move.way !== 'drag' } }),
  }
  const onMobile = placeNames({ ...sceneAsTheMoveBegan, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.mobile })
  const onDesktop = placeNames({ ...sceneAsTheMoveBegan, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.desktop })

  return new Map(
    names.flatMap(({ id }) => {
      const mobile = onMobile.get(id)
      const desktop = onDesktop.get(id)

      return mobile && desktop ? [[id, { mobile, desktop }] as const] : []
    }),
  )
}
