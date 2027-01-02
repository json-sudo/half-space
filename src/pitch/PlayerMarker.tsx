import type { SVGProps } from 'react'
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
// Wider than the plain rim, so that the yellow can be seen on a phone
const SELECTED_RIM_WIDTH = 12
// Dark lines either side of the yellow make it stand out, on the grass and on a gold goalkeeper
const OUTER_LINE = { size: 105, strokeWidth: 4.5 }
const INNER_LINE = { size: 79, strokeWidth: 3.5 }

const LABEL_SIZE = 43
const LONG_LABEL_SIZE = 34
const LONG_LABEL_LENGTH = 4

type OutlineProps = Pick<SVGProps<SVGElement>, 'className' | 'fill' | 'strokeWidth'> & {
  team: TeamId
  size: number
  'data-rim'?: 'selected' | undefined
  'data-outline'?: true
}

function Outline({ team, size, ...attributes }: OutlineProps) {
  if (team === 'myTeam') {
    return <circle r={size / 2} {...attributes} />
  }
  const cornerRadius = OPPONENT_CORNER_SHARE * SHAPE_SIZE - (SHAPE_SIZE - size) / 2

  return <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={cornerRadius} {...attributes} />
}

type Props = {
  team: TeamId
  isGoalkeeper: boolean
  label: string | null
  isSelected?: boolean
}

export function PlayerMarker({ team, isGoalkeeper, label, isSelected = false }: Props) {
  const colourName = COLOUR_NAMES[team][isGoalkeeper ? 'goalkeeper' : 'outfield']

  return (
    <>
      <Outline
        team={team}
        size={FILL_SIZE}
        className={styles['rim']}
        fill={`var(--${colourName})`}
        strokeWidth={isSelected ? SELECTED_RIM_WIDTH : RIM_WIDTH}
        data-rim={isSelected ? 'selected' : undefined}
        data-outline
      />
      {isSelected && (
        <>
          <Outline team={team} className={styles['selectedLine']} {...OUTER_LINE} />
          <Outline team={team} className={styles['selectedLine']} {...INNER_LINE} />
        </>
      )}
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
