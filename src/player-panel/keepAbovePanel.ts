// A player's ring reaches past their shape, by up to this share of the player's size
const RING_ROOM_SHARE = 0.25
// A picked-up player's arrows reach further than their ring, by up to this share
const ARROW_ROOM_SHARE = 0.6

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

export function keepInView(player: Element | null, panel: Element | null): void {
  if (!player) return

  const { top, bottom, height } = player.getBoundingClientRect()
  const arrowRoom = height * ARROW_ROOM_SHARE
  const hiddenAbove = Math.min(0, top - arrowRoom)
  const hiddenBelow = Math.max(0, bottom + arrowRoom - readVisibleBottom(panel))
  const hiddenHeight = hiddenAbove || hiddenBelow
  if (hiddenHeight !== 0) window.scrollBy(0, hiddenHeight)
}
