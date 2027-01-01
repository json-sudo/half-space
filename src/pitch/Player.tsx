import type { PitchCoordinates } from '../formations/startingCoordinates'
import type { TeamId } from '../plan/teamId'
import type { DrawnPlayer } from './followPlayers'
import styles from './Player.module.scss'
import { PlayerSizedGroup } from './PlayerSizedGroup'
import { OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'
import { useForgetOnceFaded } from './useDrawnPlayers'

export type PitchPlayer = {
  id: string
  team: TeamId
  isGoalkeeper: boolean
  label: string
  name: string | null
  coordinates: PitchCoordinates
}

const COLOUR_NAMES: Record<TeamId, { outfield: string; goalkeeper: string }> = {
  myTeam: { outfield: 'my-team', goalkeeper: 'my-goalkeeper' },
  opponent: { outfield: 'opponent', goalkeeper: 'opponent-goalkeeper' },
}

const RIM_WIDTH = 7.5
// The rim is drawn half inside and half outside the fill, so the fill is one rim smaller than the player
const FILL_SIZE = SHAPE_SIZE - RIM_WIDTH

const LABEL_SIZE = 43
const LONG_LABEL_SIZE = 34
const LONG_LABEL_LENGTH = 4

function Shape({ team, fill }: { team: TeamId; fill: string }) {
  if (team === 'myTeam') {
    return <circle className={styles['rim']} r={FILL_SIZE / 2} fill={fill} strokeWidth={RIM_WIDTH} />
  }

  return (
    <rect
      className={styles['rim']}
      x={-FILL_SIZE / 2}
      y={-FILL_SIZE / 2}
      width={FILL_SIZE}
      height={FILL_SIZE}
      rx={OPPONENT_CORNER_SHARE * SHAPE_SIZE - RIM_WIDTH / 2}
      fill={fill}
      strokeWidth={RIM_WIDTH}
    />
  )
}

export function Player({ player, forget }: { player: DrawnPlayer; forget: (playerId: string) => void }) {
  const { id, team, isGoalkeeper, label, name, coordinates, presence } = player
  useForgetOnceFaded(player, forget)
  const colourName = COLOUR_NAMES[team][isGoalkeeper ? 'goalkeeper' : 'outfield']

  return (
    <PlayerSizedGroup coordinates={coordinates} presence={presence} data-player={id} aria-hidden={presence === 'leaving' || undefined}>
      {name && <title>{name}</title>}
      <Shape team={team} fill={`var(--${colourName})`} />
      {!name && (
        <text
          className={styles['label']}
          fill={`var(--${colourName}-ink)`}
          fontSize={label.length >= LONG_LABEL_LENGTH ? LONG_LABEL_SIZE : LABEL_SIZE}
          dy="0.35em"
        >
          {label}
        </text>
      )}
    </PlayerSizedGroup>
  )
}
