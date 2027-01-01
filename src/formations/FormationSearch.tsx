import { Autocomplete, Input, ListBox, ListBoxItem, TextField } from 'react-aria-components'
import type { ModeFormation } from './formationsForMode'
import styles from './FormationSearch.module.scss'
import { matchesSearch } from './matchesSearch'

type Props = {
  id: string
  formations: readonly ModeFormation[]
  isBoxFocused: boolean
  onChoose: (formationId: string) => void
}

export function FormationSearch({ id, formations, isBoxFocused, onChoose }: Props) {
  return (
    <Autocomplete filter={matchesSearch}>
      <div id={id} className={styles['search']}>
        <TextField aria-label="Search formations">
          <Input
            className={styles['box'] ?? ''}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded="true"
            placeholder="Search formations"
            autoFocus={isBoxFocused}
          />
        </TextField>
        <ListBox
          className={styles['list'] ?? ''}
          aria-label="Other formations"
          items={formations}
          onAction={(formationId) => onChoose(String(formationId))}
          renderEmptyState={() => <span className={styles['empty']}>No other formations found</span>}
        >
          {({ name }) => <ListBoxItem className={styles['option'] ?? ''}>{name}</ListBoxItem>}
        </ListBox>
      </div>
    </Autocomplete>
  )
}
