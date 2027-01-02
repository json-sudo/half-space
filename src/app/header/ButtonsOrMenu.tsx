import type { ReactNode } from 'react'
import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components'
import { useControlsScreen } from '../../controls-screen/useControlsScreen'
import { useIsDesktopWidth } from '../../styles/breakpoint'
import styles from './ButtonsOrMenu.module.scss'
import { HeaderButton } from './HeaderButton'
import { ControlsIcon, MenuIcon } from '../../icons/icons'

type HeaderAction = {
  name: string
  icon: ReactNode
  isDisabled: boolean
  run: () => void
}

export function ButtonsOrMenu({ actions, hasModeCrashed }: { actions: readonly HeaderAction[]; hasModeCrashed: boolean }) {
  const isDesktop = useIsDesktopWidth()
  const { settingsButtonRef, open } = useControlsScreen()

  if (isDesktop) {
    return actions.map(({ name, icon, isDisabled, run }) => <HeaderButton key={name} name={name} icon={icon} isDisabled={isDisabled} onPress={run} />)
  }

  return (
    <>
      <HeaderButton ref={settingsButtonRef} name="Controls" icon={<ControlsIcon />} isDisabled={hasModeCrashed} onPress={open} />
      <MenuTrigger>
        <HeaderButton name="Menu" icon={<MenuIcon />} />
        <Popover className={styles['popover'] ?? ''} placement="bottom end">
          <Menu className={styles['menu'] ?? ''}>
            {actions.map(({ name, isDisabled, run }) => (
              <MenuItem
                key={name}
                className={styles['item'] ?? ''}
                textValue={name}
                shouldCloseOnSelect={!isDisabled}
                onAction={() => {
                  if (!isDisabled) run()
                }}
                render={(props) => ('href' in props ? <a {...props} /> : <div {...props} aria-disabled={isDisabled || undefined} />)}
              >
                <span>{name}</span>
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </MenuTrigger>
    </>
  )
}
