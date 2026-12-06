import { useEffect, useRef, useState } from 'react'
import { SPECIES } from '../three/builders'
import type { Species } from '../three/types'
import type { Studio, StudioLabel } from '../three/studio'
import { products, rupee } from '../data/products'
import { cart } from '../store/cart'
import { scrollToId, ui, useUI } from '../store/ui'
import { useReducedMotion } from './hooks'
import { Expand, Minus, Pause, Play, Plus, Reset } from './Icons'
import { StudioView } from './StudioView'

const LIST: Species[] = ['lily', 'rose', 'peony', 'tulip', 'orchid', 'hydrangea', 'anemone', 'wildflower', 'peacelily']

export function Explorer() {
  const u = useUI()
  const reduce = useReducedMotion()
  const [sp, setSp] = useState<Species>('lily')
  const [variant, setVariant] = useState(0)
  const [busy, setBusy] = useState(true)
  const [paused, setPaused] = useState(false)
  const [labelsOn, setLabelsOn] = useState(true)
  const [labels, setLabels] = useState<StudioLabel[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const studio = useRef<Studio | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const info = SPECIES[sp]
  const related = products.filter((p) => p.species === sp)

  useEffect(() => { studio.current?.showFlower(sp, variant) }, [sp, variant])
  useEffect(() => {
    if (u.explore) { setSp(u.explore.species); setVariant(u.explore.variant) }
  }, [u.explore])
  useEffect(() => { setOpen(null) }, [sp])

  // labels are positioned from the render loop; throttle React updates
  const last = useRef(0)
  const onLabels = (l: StudioLabel[]) => {
    const t = performance.now()
    if (t - last.current < 70) return
    last.current = t
    setLabels(l)
  }
  const fs = () => {
    const el = box.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.().catch(() => {})
  }
  const pick = (s: Species) => { setSp(s); setVariant(0) }

  return (
    <section id="explore" className="sec tone-dark explorer" data-tone="dark" aria-labelledby="ex-h">
      <div className="wrap">
        <div className="sechead split">
          <div>
            <p className="eyebrow">Find your bloom</p>
            <h2 id="ex-h" className="h2" style={{ marginTop: 22 }}>Turn it over in<br />your <em className="it">hands</em></h2>
          </div>
          <p className="lede">Pick a flower, change its colour, then drag to turn it. Every flower here is drawn from its own structure, not recoloured from another.</p>
        </div>

        <div className="ex">
          <nav className="ex__list" aria-label="Flowers">
            {LIST.map((s, i) => (
              <button key={s} className={s === sp ? 'on' : ''} aria-pressed={s === sp} onClick={() => pick(s)}>
                <span className="ex__no">{String(i + 1).padStart(2, '0')}</span>
                <span className="serif">{SPECIES[s].name}</span>
                <span className="ex__lat">{SPECIES[s].latin}</span>
              </button>
            ))}
          </nav>

          <div ref={box} className="ex__stage">
            <StudioView
              label={`Interactive 3D ${info.name}. Drag to rotate.`}
              motion={reduce ? 0 : 1} paused={paused}
              onReady={(s) => { studio.current = s; s.showFlower(sp, variant) }}
              onLabels={labelsOn ? onLabels : undefined} onBusy={setBusy}
            />
            {busy && <p className="ex__busy serif" role="status">Gathering petals…</p>}
            {labelsOn && !busy && labels.map((l, i) => l.show && (
              <button key={l.label} className={`pin ${open === i ? 'on' : ''}`} style={{ left: l.x, top: l.y }} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} aria-label={`${l.label}: ${l.text}`}>
                <i />{open === i ? <span className="pin__t"><b>{l.label}</b>{l.text}</span> : <span className="pin__l">{l.label}</span>}
              </button>
            ))}
            <div className="ex__ctl" role="group" aria-label="View controls">
              <button className="iconbtn" onClick={() => studio.current?.zoomBy(0.85)} aria-label="Zoom in"><Plus /></button>
              <button className="iconbtn" onClick={() => studio.current?.zoomBy(1.18)} aria-label="Zoom out"><Minus /></button>
              <button className="iconbtn" onClick={() => studio.current?.reset()} aria-label="Reset view"><Reset /></button>
              <button className="iconbtn" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? 'Resume rotation' : 'Pause rotation'}>{paused ? <Play /> : <Pause />}</button>
              <button className="iconbtn" onClick={fs} aria-label="Full screen"><Expand /></button>
              <button className={`chip chip--d ${labelsOn ? 'on' : ''}`} onClick={() => setLabelsOn((v) => !v)} aria-pressed={labelsOn}>Labels</button>
            </div>
            <p className="ex__hint" aria-hidden>Drag to turn · pinch or Ctrl + scroll to zoom · click for a ripple</p>
          </div>

          <div className="ex__info">
            <p className="eyebrow">{info.season}</p>
            <h3 className="serif ex__name">{info.name}</h3>
            <p className="ex__body">{info.blurb}</p>
            <ul className="ex__traits">{info.traits.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="ex__sw" role="group" aria-label="Colour">
              <span className="ex__swl">Colour · <b>{info.variants[variant]?.name}</b></span>
              <div>
                {info.variants.map((v) => (
                  <button key={v.id} className={variant === v.id ? 'on' : ''} style={{ background: v.swatch }} onClick={() => setVariant(v.id)} aria-pressed={variant === v.id} aria-label={v.name} title={v.name} />
                ))}
              </div>
            </div>
            <div className="ex__rel">
              <h4 className="eyebrow">Arrangements with {info.name.toLowerCase()}</h4>
              {related.length ? related.map((p) => (
                <div key={p.id} className="ex__prod">
                  <button onClick={() => ui.openProduct(p.id)}><span className="serif">{p.name}</span><span>{rupee(p.price)}</span></button>
                  <button className="btn btn--ghost btn--sm" onClick={() => cart.add(p)}>Add</button>
                </div>
              )) : (
                <p className="muted">Not sold on its own yet. <button className="linkbtn" onClick={() => scrollToId('builder')}>Build a bouquet</button> to include it.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
