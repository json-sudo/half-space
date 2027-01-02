import type { DrawnPlayer } from './followPlayers'
import { PlayerMarker } from './PlayerMarker'
import { PlayerSizedGroup } from './PlayerSizedGroup'
import { Ring } from './Ring'

export function RaisedCopy({ player, isRaised }: { player: DrawnPlayer; isRaised: boolean }) {
  const { id, team, isGoalkeeper, label, name, coordinates, presence } = player

  return (
    <PlayerSizedGroup
      coordinates={coordinates}
      presence={presence}
      data-raised-copy={id}
      data-raised={isRaised || undefined}
      data-selects={presence === 'leaving' ? undefined : id}
    >
      {name && <title>{name}</title>}
      <PlayerMarker team={team} isGoalkeeper={isGoalkeeper} label={name ? null : label} />
      {isRaised && <Ring kind="selected" isSquare={team === 'opponent'} />}
    </PlayerSizedGroup>
  )
}
