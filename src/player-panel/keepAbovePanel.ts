// A player's ring reaches past their shape, by up to this share of the player's size
const RING_ROOM_SHARE = 0.25

function isStuck(panel: Element | null): panel is Element {
  return panel !== null && getComputedStyle(panel).position === 'sticky'
}

export function readVisibleBottom(panel: Element | null): number {
  return isStuck(panel) ? panel.getBoundingClientRect().top : window.innerHeight
}

export function keepAbovePanel(player: Element | null, panel: Element | null): void {
  if (!player || !isStuck(panel)) return

  const { bottom, height } = player.getBoundingClientRect()
  const coveredHeight = bottom + height * RING_ROOM_SHARE - panel.getBoundingClientRect().top
  if (coveredHeight > 0) window.scrollBy(0, coveredHeight)
}
