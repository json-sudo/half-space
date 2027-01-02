import type { CSSProperties } from 'react'
import type { DrawnPlayer } from './followPlayers'
import { NAME_LINE_HEIGHT, NAME_OUTLINE_WIDTH, NAME_SIZE, placeName } from './placeName'
import styles from './PlayerName.module.scss'
import { PlayerSizedGroup } from './PlayerSizedGroup'
import { PLAYER_SHARE_OF_PITCH_WIDTH } from './shapeSizes'
import { toNameLines } from './toNameLines'
import transitionStyles from './transition.module.scss'
import { useTextWidth } from './useTextWidth'

export function PlayerName({ player, name }: { player: DrawnPlayer; name: string }) {
  const { id, coordinates, presence } = player
  const lines = toNameLines(name)
  const { textRef, width } = useTextWidth()
  const nameToPlace = { coordinates, width, lineCount: lines.length }
  const onMobile = placeName({ ...nameToPlace, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.mobile })
  const onDesktop = placeName({ ...nameToPlace, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.desktop })
  const offsets: CSSProperties & Record<`--${string}`, string> = {
    '--mobile-name-x': `${onMobile.x}px`,
    '--mobile-name-y': `${onMobile.y}px`,
    '--desktop-name-x': `${onDesktop.x}px`,
    '--desktop-name-y': `${onDesktop.y}px`,
  }

  const redrawWithoutSlidingKey = `${width} ${lines.join(' ')}`

  return (
    <PlayerSizedGroup
      coordinates={coordinates}
      presence={presence}
      data-player-name={id}
      data-selects={presence === 'leaving' ? undefined : id}
      aria-hidden="true"
    >
      <title>{name}</title>
      <text
        key={redrawWithoutSlidingKey}
        ref={textRef}
        className={`${styles['name']} ${transitionStyles['transition']}`}
        style={offsets}
        fontSize={NAME_SIZE}
        strokeWidth={NAME_OUTLINE_WIDTH}
      >
        {lines.map((line, lineIndex) => (
          <tspan key={lineIndex} x={0} dy={lineIndex === 0 ? 0 : NAME_LINE_HEIGHT}>
            {line}
          </tspan>
        ))}
      </text>
    </PlayerSizedGroup>
  )
}
