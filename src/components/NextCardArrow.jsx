/**
 * Simple static "V" chevron placed directly below a snap card.
 * Clicking it scrolls the parent scroll pane to center the next .snap-card.
 */
export function scrollPaneToElement(pane, el, align = 'center') {
  if (!pane || !el) return
  const paneRect = pane.getBoundingClientRect()
  const elRect = el.getBoundingClientRect()
  const elTop = elRect.top - paneRect.top + pane.scrollTop
  const target =
    align === 'start'
      ? elTop
      : elTop - Math.max(0, (pane.clientHeight - elRect.height) / 2)
  pane.scrollTo({ top: Math.max(0, target), behavior: 'smooth' })
}

// eslint-disable-next-line react/prop-types
export default function NextCardArrow({ className = '' }) {
  const handleClick = (e) => {
    e.stopPropagation()
    const btn = e.currentTarget
    const card = btn.closest('.snap-card')
    const pane = btn.closest('[data-scroll-pane]')
    if (!card || !pane) return
    const cards = Array.from(pane.querySelectorAll('.snap-card'))
    const next = cards[cards.indexOf(card) + 1]
    if (next) scrollPaneToElement(pane, next, 'center')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Scroll to next"
      className={`mt-3 sm:mt-4 p-1.5 text-slate-400 hover:text-slate-700 dark:text-stone-600 dark:hover:text-stone-300 transition-colors ${className}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>
  )
}
