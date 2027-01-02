import { type ComponentProps, type RefObject, useId, useLayoutEffect } from 'react'
import { Button } from 'react-aria-components'
import { CloseIcon } from '../icons/icons'
import { BALL_ID, BallShape } from '../pitch/Ball'
import { getPositionTitle, getTeamTitle } from '../pitch/describePlayer'
import type { PitchPlayer } from '../pitch/Player'
import { PlayerMarker } from '../pitch/PlayerMarker'
import { SHAPE_SIZE } from '../pitch/shapeSizes'
import { NameField } from './NameField'
import styles from './PlayerPanel.module.scss'

const MARKER_VIEW_BOX = `${-SHAPE_SIZE / 2} ${-SHAPE_SIZE / 2} ${SHAPE_SIZE} ${SHAPE_SIZE}`

function useReportFocusLostOnRemoval(panelRef: RefObject<HTMLElement | null>, onFocusLost: () => void): void {
  useLayoutEffect(() => {
    const panel = panelRef.current

    return () => {
      if (panel?.contains(document.activeElement)) queueMicrotask(onFocusLost)
    }
  }, [panelRef, onFocusLost])
}

type Props = {
  subject: PitchPlayer | typeof BALL_ID
  panelRef: RefObject<HTMLElement | null>
  closeButtonRef: RefObject<HTMLButtonElement | null>
  close: () => void
  onRemovedWithFocus: () => void
  nameField: Omit<ComponentProps<typeof NameField>, 'name'>
}

export function PlayerPanel({ subject, panelRef, closeButtonRef, close, onRemovedWithFocus, nameField }: Props) {
  const titleId = useId()
  useReportFocusLostOnRemoval(panelRef, onRemovedWithFocus)

  return (
    <section ref={panelRef} className={styles['panel']} aria-labelledby={titleId}>
      <div className={styles['header']}>
        <svg className={styles['marker']} viewBox={MARKER_VIEW_BOX} aria-hidden="true">
          {subject === BALL_ID ? <BallShape /> : <PlayerMarker team={subject.team} isGoalkeeper={subject.isGoalkeeper} label={subject.label} />}
        </svg>
        <div className={styles['title']}>
          <h2 id={titleId}>{subject === BALL_ID ? 'Ball' : getPositionTitle(subject)}</h2>
          {subject !== BALL_ID && <p>{getTeamTitle(subject.team)}</p>}
        </div>
        <Button ref={closeButtonRef} className={styles['close'] ?? ''} aria-label="Close" onPress={close}>
          <CloseIcon />
        </Button>
      </div>
      {subject !== BALL_ID && <NameField key={subject.id} name={subject.name} {...nameField} />}
    </section>
  )
}
