import { FocusRing } from './FocusRing'
import type { DrawnPlayer } from './followPlayers'
import { HeldArrows } from './HeldArrows'
import { PlayerMarker } from './PlayerMarker'
import { PlayerSizedGroup } from './PlayerSizedGroup'

type Props = {
  player: DrawnPlayer
  isRaised: boolean
  isSelected: boolean
  isMoving: boolean
  isHeld: boolean
  isKeyboardReached: boolean
  nameTextId: string
  shadowId: string
}

export function RaisedCopy({ player, isRaised, isSelected, isMoving, isHeld, isKeyboardReached, nameTextId, shadowId }: Props) {
  const { id, team, isGoalkeeper, label, name, coordinates, presence } = player

  return (
    <PlayerSizedGroup
      coordinates={coordinates}
      presence={presence}
      isMoving={isMoving}
      data-raised-copy={id}
      data-raised={isRaised || undefined}
      data-keyboard-reached={isKeyboardReached || undefined}
      data-selects={presence === 'leaving' ? undefined : id}
    >
      {name && <title>{name}</title>}
      <g filter={isHeld ? `url(#${shadowId})` : undefined} data-held-shadow={isHeld || undefined}>
        <PlayerMarker team={team} isGoalkeeper={isGoalkeeper} label={name ? null : label} isSelected={isRaised && isSelected} />
      </g>
      {isKeyboardReached && <FocusRing isSquare={team === 'opponent'} nameToRedrawId={name ? nameTextId : undefined} />}
      {isHeld && <HeldArrows />}
    </PlayerSizedGroup>
  )
}
