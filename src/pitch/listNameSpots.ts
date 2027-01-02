import type { PitchCoordinates } from '../formations/startingCoordinates'
import type { DrawnPlayer } from './followPlayers'
import { placeNames, type NameSpot } from './placeNames'
import { PLAYER_SHARE_OF_PITCH_WIDTH } from './shapeSizes'

export type NameSpots = { mobile: NameSpot; desktop: NameSpot }

type Props = {
  players: readonly DrawnPlayer[]
  visitingOrder: readonly string[]
  ball: PitchCoordinates | null
  widths: Readonly<Record<string, number>>
}

export function listNameSpots({ players, visitingOrder, ball, widths }: Props): ReadonlyMap<string, NameSpots> {
  const present = players.filter(({ presence }) => presence !== 'leaving')
  const getTurn = ({ id }: DrawnPlayer) => {
    const turn = visitingOrder.indexOf(id)

    return turn === -1 ? visitingOrder.length : turn
  }
  const names = present
    .filter(({ name }) => name)
    .toSorted((first, second) => getTurn(first) - getTurn(second))
    .map(({ id }) => ({ id, width: widths[id] ?? 0 }))
  const scene = { players: present, names, ball }
  const onMobile = placeNames({ ...scene, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.mobile })
  const onDesktop = placeNames({ ...scene, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.desktop })

  return new Map(
    names.flatMap(({ id }) => {
      const mobile = onMobile.get(id)
      const desktop = onDesktop.get(id)

      return mobile && desktop ? [[id, { mobile, desktop }] as const] : []
    }),
  )
}
