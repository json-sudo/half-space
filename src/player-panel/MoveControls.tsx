import type { ComponentType, RefObject } from 'react'
import { Button } from 'react-aria-components'
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon } from '../icons/icons'
import { type Direction, stepTowards } from '../pitch/arrowStep'
import type { PitchMetres } from '../plan/pitchMeasurements'
import styles from './MoveControls.module.scss'
import buttonStyles from './panelButton.module.scss'

const ARROWS: readonly { direction: Direction; label: string; Icon: ComponentType }[] = [
  { direction: 'up', label: 'Move up', Icon: ArrowUpIcon },
  { direction: 'left', label: 'Move left', Icon: ArrowLeftIcon },
  { direction: 'down', label: 'Move down', Icon: ArrowDownIcon },
  { direction: 'right', label: 'Move right', Icon: ArrowRightIcon },
]

type Props = {
  upButtonRef: RefObject<HTMLButtonElement | null>
  onStep: (metres: PitchMetres) => void
  onDone: () => void
  onCancel: () => void
}

export function MoveControls({ upButtonRef, onStep, onDone, onCancel }: Props) {
  const button = buttonStyles['button'] ?? ''

  return (
    <div className={styles['controls']}>
      <p>Choose a spot on the pitch, or use the arrows.</p>
      <div className={styles['keys']}>
        <div className={styles['arrows']}>
          {ARROWS.map(({ direction, label, Icon }) => (
            <Button
              key={direction}
              ref={direction === 'up' ? upButtonRef : null}
              className={`${button} ${styles[direction]}`}
              aria-label={label}
              onPress={() => onStep(stepTowards(direction))}
            >
              <Icon />
            </Button>
          ))}
        </div>
        <div className={styles['endings']}>
          <Button className={`${button} ${buttonStyles['filled']}`} onPress={onDone}>
            Done
          </Button>
          <Button className={button} onPress={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
