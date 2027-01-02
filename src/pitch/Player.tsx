import type { PitchCoordinates } from '../formations/startingCoordinates'
import type { TeamId } from '../plan/teamId'
import type { Zone } from '../plan/zones'
import { describePlayer } from './describePlayer'
import type { DrawnPlayer } from './followPlayers'
import { PlayerMarker } from './PlayerMarker'
import { PlayerSizedGroup } from './PlayerSizedGroup'
import { Ring } from './Ring'
import { toPitchButton } from './selectable'
import { useForgetOnceFaded } from './useDrawnPlayers'

export type PitchPlayer = {
  id: string
  team: TeamId
  isGoalkeeper: boolean
  label: string
  name: string | null
  spokenPosition: string | null
  coordinates: PitchCoordinates
  zone: Zone
}

type Props = {
  player: DrawnPlayer
  isSelected: boolean
  isTabStop: boolean
  forget: (playerId: string) => void
}

export function Player({ player, isSelected, isTabStop, forget }: Props) {
  const { id, team, isGoalkeeper, label, name, coordinates, presence } = player
  useForgetOnceFaded(player, forget)
  const attributes =
    presence === 'leaving' ? { 'aria-hidden': true, tabIndex: -1 } : toPitchButton({ id, description: describePlayer(player), isSelected, isTabStop })

  return (
    <PlayerSizedGroup {...attributes} coordinates={coordinates} presence={presence} data-player={id}>
      {name && <title>{name}</title>}
      <PlayerMarker team={team} isGoalkeeper={isGoalkeeper} label={name ? null : label} />
      {presence !== 'leaving' && <Ring kind="focus" isSquare={team === 'opponent'} isAroundAnotherRing={isSelected} />}
    </PlayerSizedGroup>
  )
}
