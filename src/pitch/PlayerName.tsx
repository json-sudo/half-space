import { type CSSProperties, useState } from 'react'
import { hasSameContents } from '../plan/keepIfUnchanged'
import { shortenName } from '../plan/playerName'
import type { DrawnPlayer } from './followPlayers'
import type { NameSpots } from './listNameSpots'
import { NAME_OUTLINE_WIDTH, NAME_SIZE } from './placeNames'
import styles from './PlayerName.module.scss'
import { PlayerSizedGroup } from './PlayerSizedGroup'
import transitionStyles from './transition.module.scss'

function toOffsets({ mobile, desktop }: NameSpots): CSSProperties & Record<`--${string}`, string> {
  return {
    '--mobile-name-x': `${mobile.x}px`,
    '--mobile-name-y': `${mobile.y}px`,
    '--desktop-name-x': `${desktop.x}px`,
    '--desktop-name-y': `${desktop.y}px`,
  }
}

type Props = {
  textId: string
  player: DrawnPlayer
  name: string
  width: number
  spots: NameSpots | undefined
  isMoving: boolean
}

export function PlayerName({ textId, player, name, width, spots, isMoving }: Props) {
  const { id, coordinates, presence } = player
  const [lastSpots, setLastSpots] = useState(spots)
  if (spots && !hasSameContents(spots, lastSpots)) {
    setLastSpots(spots)
  }
  const shownSpots = spots ?? lastSpots
  const shown = shortenName(name)
  const redrawWithoutSlidingKey = `${width} ${shown}`

  return (
    <PlayerSizedGroup
      coordinates={coordinates}
      presence={presence}
      isMoving={isMoving}
      data-player-name={id}
      data-selects={presence === 'leaving' ? undefined : id}
      aria-hidden="true"
    >
      <title>{name}</title>
      <text
        key={redrawWithoutSlidingKey}
        id={textId}
        data-name-text={id}
        data-moving={isMoving || undefined}
        className={`${styles['name']} ${transitionStyles['transition']}`}
        style={shownSpots && toOffsets(shownSpots)}
        fontSize={NAME_SIZE}
        strokeWidth={NAME_OUTLINE_WIDTH}
      >
        {shown}
      </text>
    </PlayerSizedGroup>
  )
}
