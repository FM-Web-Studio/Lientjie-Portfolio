import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from './KebabMenu.module.css'

const GAP = 6
const EDGE = 8

// Closes whichever menu is open, so only one is ever open at a time.
let closeCurrent = null

/**
 * The ⋮ menu every admin list item uses for its actions. It opens on top of the
 * page (so no card can clip it) and flips above the button near the bottom of
 * the screen. Danger items go last, after a separator.
 *
 * @param {({ label: string, onClick: () => void, danger?: boolean, disabled?: boolean } | false | null)[]} items
 *   falsy entries are skipped, so callers can write `cond && { ... }`
 * @param {string} ariaLabel accessible name for the button, e.g. "More actions for Pavilion"
 */
export default function KebabMenu({ items = [], ariaLabel = 'More actions', className = '' }) {
  const shown = items.filter(Boolean)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const trigger = useRef(null)
  const menu = useRef(null)
  const menuId = useId()

  const close = useCallback((refocus = false) => {
    setOpen(false)
    setPos(null)
    if (refocus) trigger.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const mine = () => close()
    if (closeCurrent) closeCurrent()
    closeCurrent = mine
    return () => { if (closeCurrent === mine) closeCurrent = null }
  }, [open, close])

  // Measured before paint, so the menu never shows at the wrong spot first.
  useLayoutEffect(() => {
    if (!open || !trigger.current || !menu.current) return
    const r = trigger.current.getBoundingClientRect()
    const { offsetWidth: w, offsetHeight: h } = menu.current
    const fitsBelow = r.bottom + GAP + h <= window.innerHeight - EDGE
    setPos({
      top: fitsBelow ? r.bottom + GAP : Math.max(EDGE, r.top - GAP - h),
      left: Math.min(Math.max(EDGE, r.right - w), window.innerWidth - w - EDGE),
      up: !fitsBelow,
    })
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onOutside = (e) => {
      if (!menu.current?.contains(e.target) && !trigger.current?.contains(e.target)) close()
    }
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(true) } }
    const onAway = () => close()
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onAway, true)
    window.addEventListener('resize', onAway)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onAway, true)
      window.removeEventListener('resize', onAway)
    }
  }, [open, close])

  // preventScroll: a scroll here would count as "scrolling away" and close the menu at once.
  useEffect(() => {
    if (pos) menu.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus({ preventScroll: true })
  }, [pos])

  function onMenuKey(e) {
    const buttons = [...menu.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    const at = buttons.indexOf(document.activeElement)
    let next
    if (e.key === 'ArrowDown') next = (at + 1) % buttons.length
    else if (e.key === 'ArrowUp') next = (at - 1 + buttons.length) % buttons.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = buttons.length - 1
    else if (e.key === 'Tab') { e.preventDefault(); close(true); return }
    else return
    e.preventDefault()
    buttons[next]?.focus({ preventScroll: true })
  }

  if (!shown.length) return null
  const firstDanger = shown.findIndex(item => item.danger)

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`${styles.trigger} ${className}`}
        onClick={(e) => { e.stopPropagation(); if (open) close(); else setOpen(true) }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setOpen(true) }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="10" cy="16" r="1.6" />
        </svg>
      </button>
      {open && createPortal(
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          className={styles.menu}
          data-up={pos?.up || undefined}
          style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' }}
          onKeyDown={onMenuKey}
          // The menu lives in <body> but React still bubbles its clicks to the row it came from.
          onClick={(e) => e.stopPropagation()}
        >
          {shown.map((item, i) => (
            <Fragment key={item.label}>
              {i === firstDanger && i > 0 && <div role="separator" className={styles.sep} />}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={`${styles.item} ${item.danger ? styles.danger : ''}`}
                disabled={item.disabled}
                onClick={() => { close(true); item.onClick?.() }}
              >
                {item.label}
              </button>
            </Fragment>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
