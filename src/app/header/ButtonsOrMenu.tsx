import type { ReactNode } from 'react'
import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components'
import { useIsDesktopWidth } from '../../styles/breakpoint'
import styles from './ButtonsOrMenu.module.scss'
import { HeaderButton } from './HeaderButton'
import { ControlsIcon, MenuIcon } from './icons'

type HeaderAction = {
  name: string
  icon: ReactNode
  isDisabled: boolean
  run: () => void
}

export function ButtonsOrMenu({ actions }: { actions: readonly HeaderAction[] }) {
  const isDesktop = useIsDesktopWidth()

  if (isDesktop) {
    return actions.map(({ name, icon, isDisabled, run }) => <HeaderButton key={name} name={name} icon={icon} isDisabled={isDisabled} onPress={run} />)
  }

  return (
    <>
      <HeaderButton name="Controls" icon={<ControlsIcon />} />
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
