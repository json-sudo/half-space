import styles from './Ring.module.scss'
import { OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'

const GAP_FROM_SHAPE = 9
const GAP_WHEN_AROUND_ANOTHER_RING = 26
// The edge is the wider stroke under the colour, so it shows on both sides of it
const EDGE_WIDTH = 17
const COLOUR_WIDTH = 9

type StrokeProps = {
  className: string | undefined
  width: number
  isSquare: boolean
  gap: number
  shapeRadius: number
}

function Stroke({ className, width, isSquare, gap, shapeRadius }: StrokeProps) {
  const radius = shapeRadius + gap
  if (!isSquare) {
    return <circle className={className} r={radius} strokeWidth={width} />
  }

  return (
    <rect
      className={className}
      x={-radius}
      y={-radius}
      width={2 * radius}
      height={2 * radius}
      rx={OPPONENT_CORNER_SHARE * SHAPE_SIZE + gap}
      strokeWidth={width}
    />
  )
}

type Props = {
  kind: 'selected' | 'focus'
  isSquare?: boolean
  isAroundAnotherRing?: boolean
  shapeRadius?: number
}

export function Ring({ kind, isSquare = false, isAroundAnotherRing = false, shapeRadius = SHAPE_SIZE / 2 }: Props) {
  const stroke = { isSquare, shapeRadius, gap: isAroundAnotherRing ? GAP_WHEN_AROUND_ANOTHER_RING : GAP_FROM_SHAPE }

  return (
    <g className={styles['ring']} data-ring={kind}>
      <Stroke {...stroke} className={styles['edge']} width={EDGE_WIDTH} />
      <Stroke {...stroke} className={styles['colour']} width={COLOUR_WIDTH} />
    </g>
  )
}
