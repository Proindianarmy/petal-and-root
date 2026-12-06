import { useEffect, useRef, useState } from 'react'
import type { Studio, StudioLabel } from '../three/studio'
import { detectTier, webglAvailable } from '../three/support'

export interface StudioApi {
  studio: Studio | null
}

/** canvas + lifecycle for a Studio. Created when near the viewport, paused when away. */
export function StudioView({ onReady, onLabels, onBusy, motion, paused, className = '', label }: {
  onReady: (s: Studio) => void
  onLabels?: (l: StudioLabel[]) => void
  onBusy?: (b: boolean) => void
  motion: number
  paused: boolean
  className?: string
  label: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const st = useRef<Studio | null>(null)
  const [no, setNo] = useState(false)
  const cbs = useRef({ onReady, onLabels, onBusy })
  cbs.current = { onReady, onLabels, onBusy }

  useEffect(() => {
    if (!webglAvailable()) { setNo(true); return }
    const el = box.current!
    let created = false
    let io2: IntersectionObserver | null = null
    const create = async () => {
      if (created) return
      created = true
      const { Studio } = await import('../three/studio')
      if (!canvas.current) return
      const s = new Studio(canvas.current, detectTier())
      st.current = s
      s.onLabels = (l) => cbs.current.onLabels?.(l)
      s.onBusy = (b) => cbs.current.onBusy?.(b)
      cbs.current.onReady(s)
      io2 = new IntersectionObserver(([e]) => s.setVisible(e.isIntersecting), { rootMargin: '5%' })
      io2.observe(el)
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { create(); io.disconnect() } }, { rootMargin: '700px' })
    io.observe(el)
    const ro = new ResizeObserver(() => st.current?.resize())
    ro.observe(el)
    return () => {
      io.disconnect(); io2?.disconnect(); ro.disconnect()
      st.current?.dispose(); st.current = null
    }
  }, [])
  useEffect(() => { if (st.current) { st.current.motion = motion; st.current.paused = paused } }, [motion, paused])

  return (
    <div ref={box} className={`sv ${className}`}>
      <canvas ref={canvas} role="img" aria-label={label} data-zoomable />
      {no && <p className="sv__no">3D view needs WebGL, which this browser does not offer. The list beside this panel still describes every flower.</p>}
    </div>
  )
}
