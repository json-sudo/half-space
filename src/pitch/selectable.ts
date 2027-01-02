export function toPitchButton({
  id,
  description,
  isSelected,
  isTabStop,
}: {
  id: string
  description: string
  isSelected: boolean
  isTabStop: boolean
}) {
  return {
    role: 'button',
    tabIndex: isTabStop ? 0 : -1,
    'data-selects': id,
    'aria-label': description,
    'aria-pressed': isSelected,
  }
}

export function findSelectableId(target: EventTarget): string | null {
  if (!(target instanceof Element)) return null

  return target.closest('[data-selects]')?.getAttribute('data-selects') ?? null
}
