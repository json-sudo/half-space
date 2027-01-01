import breakpoint from './breakpoint.module.scss'

export function isDesktopWidth(): boolean {
  const desktopWidth = breakpoint['desktopWidth']
  if (!desktopWidth) {
    throw new Error('breakpoint.module.scss does not export desktopWidth')
  }

  return window.matchMedia(`(min-width: ${desktopWidth})`).matches
}
