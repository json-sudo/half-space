import type { DrawnPlayer } from './followPlayers'
import { PlayerMarker } from './PlayerMarker'
import { PlayerSizedGroup } from './PlayerSizedGroup'

type Props = {
  player: DrawnPlayer
  isRaised: boolean
  isSelected: boolean
  isMoving: boolean
}

export function RaisedCopy({ player, isRaised, isSelected, isMoving }: Props) {
  const { id, team, isGoalkeeper, label, name, coordinates, presence } = player

  return (
    <PlayerSizedGroup
      coordinates={coordinates}
      presence={presence}
      isMoving={isMoving}
      data-raised-copy={id}
      data-raised={isRaised || undefined}
      data-selects={presence === 'leaving' ? undefined : id}
    >
      {name && <title>{name}</title>}
      <PlayerMarker team={team} isGoalkeeper={isGoalkeeper} label={name ? null : label} isSelected={isRaised && isSelected} />
    </PlayerSizedGroup>
  )
}
