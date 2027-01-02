import styles from './HeldArrows.module.scss'
import { SHAPE_SIZE } from './shapeSizes'

// In the units of a player, who is 100 across. Clear of the keyboard ring, which ends 18 past the shape
const GAP_FROM_SHAPE = 32
const CHEVRON_DEPTH = 9
const CHEVRON_HALF_WIDTH = 9

function drawChevrons(shapeRadius: number): string {
  const base = shapeRadius + GAP_FROM_SHAPE
  const tip = base + CHEVRON_DEPTH
  const side = CHEVRON_HALF_WIDTH

  return [
    `M${-side} ${-base}L0 ${-tip} ${side} ${-base}`,
    `M${-side} ${base}L0 ${tip} ${side} ${base}`,
    `M${-base} ${-side}L${-tip} 0 ${-base} ${side}`,
    `M${base} ${-side}L${tip} 0 ${base} ${side}`,
  ].join('')
}

export function HeldArrows({ shapeRadius = SHAPE_SIZE / 2 }: { shapeRadius?: number }) {
  const chevrons = drawChevrons(shapeRadius)

  return (
    <g className={styles['arrows']} data-held-arrows="">
      <path className={styles['edge']} d={chevrons} />
      <path className={styles['colour']} d={chevrons} />
    </g>
  )
}
