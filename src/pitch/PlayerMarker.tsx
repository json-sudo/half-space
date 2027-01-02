import type { TeamId } from '../plan/teamId'
import styles from './PlayerMarker.module.scss'
import { OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'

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

type Props = {
  team: TeamId
  isGoalkeeper: boolean
  label: string | null
}

export function PlayerMarker({ team, isGoalkeeper, label }: Props) {
  const colourName = COLOUR_NAMES[team][isGoalkeeper ? 'goalkeeper' : 'outfield']

  return (
    <>
      <Shape team={team} fill={`var(--${colourName})`} />
      {label !== null && (
        <text
          className={styles['label']}
          fill={`var(--${colourName}-ink)`}
          fontSize={label.length >= LONG_LABEL_LENGTH ? LONG_LABEL_SIZE : LABEL_SIZE}
          dy="0.35em"
        >
          {label}
        </text>
      )}
    </>
  )
}
