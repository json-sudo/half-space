// A player's ring reaches past their shape, by up to this share of the player's size
const RING_ROOM_SHARE = 0.25

export function keepAbovePanel(player: Element | null, panel: Element | null): void {
  if (!player || !panel || getComputedStyle(panel).position !== 'sticky') return

  const { bottom, height } = player.getBoundingClientRect()
  const coveredHeight = bottom + height * RING_ROOM_SHARE - panel.getBoundingClientRect().top
  if (coveredHeight > 0) window.scrollBy(0, coveredHeight)
}
