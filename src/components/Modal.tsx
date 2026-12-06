import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Close } from './Icons'
import { useScrollLock } from './hooks'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

interface Props {
  open: boolean
  onClose: () => void
  label: string
  side?: 'right' | 'center'
  className?: string
  children: React.ReactNode
}

/** accessible dialog: focus trap, escape to close, scroll lock, focus returns to the opener */
export function Modal({ open, onClose, label, side = 'center', className = '', children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useScrollLock(open)
  useEffect(() => {
    if (!open) return
    opener.current = document.activeElement
    const el = ref.current
    const first = el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOCUSABLE)
    setTimeout(() => first?.focus(), 30)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
      }
      if (e.key !== 'Tab' || !el) return
      const f = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null)
      if (!f.length) return
      const a = f[0], z = f[f.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      ;(opener.current as HTMLElement | null)?.focus?.()
    }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className={`modal modal--${side}`} role="presentation">
      <div className="modal__scrim" onClick={onClose} />
      <div ref={ref} className={`modal__panel ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        <button className="modal__x iconbtn" onClick={onClose} aria-label="Close"><Close /></button>
        {children}
      </div>
    </div>,
    document.body,
  )
}
