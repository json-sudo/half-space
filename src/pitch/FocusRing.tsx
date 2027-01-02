import styles from './FocusRing.module.scss'
import { OPPONENT_CORNER_SHARE, SHAPE_SIZE } from './shapeSizes'

const GAP_FROM_SHAPE = 9
// The edge is the wider stroke under the colour, so it shows on both sides of it
const EDGE_WIDTH = 17
const COLOUR_WIDTH = 9

type StrokeProps = {
  className: string | undefined
  width: number
  isSquare: boolean
  shapeRadius: number
}

function Stroke({ className, width, isSquare, shapeRadius }: StrokeProps) {
  const radius = shapeRadius + GAP_FROM_SHAPE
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
      rx={OPPONENT_CORNER_SHARE * SHAPE_SIZE + GAP_FROM_SHAPE}
      strokeWidth={width}
    />
  )
}

type Props = {
  isSquare?: boolean
  shapeRadius?: number
  nameToRedrawId?: string | undefined
}

export function FocusRing({ isSquare = false, shapeRadius = SHAPE_SIZE / 2, nameToRedrawId }: Props) {
  const stroke = { isSquare, shapeRadius }

  return (
    <g className={styles['ring']} data-ring="focus">
      <Stroke {...stroke} className={styles['edge']} width={EDGE_WIDTH} />
      <Stroke {...stroke} className={styles['colour']} width={COLOUR_WIDTH} />
      {nameToRedrawId && <use href={`#${nameToRedrawId}`} />}
    </g>
  )
}
