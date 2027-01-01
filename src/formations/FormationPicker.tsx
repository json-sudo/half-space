import { useId } from 'react'
import { Button } from 'react-aria-components'
import { CaretIcon } from './CaretIcon'
import styles from './FormationPicker.module.scss'
import { FormationSearch } from './FormationSearch'
import { getFormationsForMode, type Mode } from './formationsForMode'
import { useFormationList } from './useFormationList'

const IDS_WITH_BUTTONS = ['4-3-3', '4-2-3-1']

type Props = {
  mode: Mode
  heading: string
  chosenFormationId: string | null
  onChoose: (formationId: string) => void
}

export function FormationPicker({ mode, heading, chosenFormationId, onChoose }: Props) {
  const list = useFormationList()
  const headingId = useId()
  const searchId = useId()
  const formations = getFormationsForMode(mode)
  const buttonFormations = formations.filter(({ id }) => IDS_WITH_BUTTONS.includes(id))
  const otherFormations = formations.filter(({ id }) => !IDS_WITH_BUTTONS.includes(id))
  const chosenOther = otherFormations.find(({ id }) => id === chosenFormationId)

  function chooseByButton(formationId: string) {
    list.close()
    onChoose(formationId)
  }

  function chooseFromList(formationId: string) {
    list.removeListThenFocusMore()
    onChoose(formationId)
  }

  return (
    <div
      ref={list.pickerRef}
      className={styles['picker']}
      role="group"
      aria-labelledby={headingId}
      onBlur={list.closeWhenFocusLeaves}
      onKeyDownCapture={list.closeOnEscape}
    >
      <h2 id={headingId} className={styles['heading']}>
        {heading}
      </h2>
      <div className={styles['buttons']}>
        {buttonFormations.map(({ id, name }) => (
          <Button key={id} className={styles['button'] ?? ''} aria-pressed={id === chosenFormationId} onPress={() => chooseByButton(id)}>
            {name}
          </Button>
        ))}
        <Button
          ref={list.moreButtonRef}
          className={styles['button'] ?? ''}
          aria-pressed={chosenOther !== undefined}
          aria-expanded={list.isOpen}
          {...(list.isOpen && { 'aria-controls': searchId })}
          onPress={list.toggle}
        >
          {chosenOther?.name ?? 'More'}
          <CaretIcon />
        </Button>
      </div>
      {list.isOpen && <FormationSearch id={searchId} formations={otherFormations} isBoxFocused={list.isSearchBoxFocused} onChoose={chooseFromList} />}
    </div>
  )
}
