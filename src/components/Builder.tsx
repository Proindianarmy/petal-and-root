import { useEffect, useMemo, useRef, useState } from 'react'
import { rupee, stems } from '../data/products'
import { cart } from '../store/cart'
import type { Studio } from '../three/studio'
import { useReducedMotion } from './hooks'
import { Minus, Pause, Play, Plus, Reset } from './Icons'
import { StudioView } from './StudioView'

const WRAPS = [
  { id: 'kraft', name: 'Kraft paper', price: 0, c: '#b89a74', a: '#8f7650', b: '#c9ae84' },
  { id: 'ivory', name: 'Ivory tissue', price: 120, c: '#efe7d6', a: '#d6cbb4', b: '#f4ede0' },
  { id: 'forest', name: 'Forest paper', price: 120, c: '#2f4a3a', a: '#1c3226', b: '#3f6150' },
]
const PRESETS: { name: string; counts: Record<string, number> }[] = [
  { name: 'Romantic', counts: { rose: 5, lily: 2, peony: 0, tulip: 0, foliage: 3 } },
  { name: 'Spring', counts: { rose: 0, lily: 0, peony: 3, tulip: 6, foliage: 2 } },
  { name: 'Soft & full', counts: { rose: 3, lily: 0, peony: 4, tulip: 0, foliage: 3 } },
]
const MAX = 24
const same = (a: Record<string, number>, b: Record<string, number>) => stems.every((s) => (a[s.id] ?? 0) === (b[s.id] ?? 0))

export function Builder() {
  const reduce = useReducedMotion()
  const [counts, setCounts] = useState<Record<string, number>>({ rose: 4, lily: 2, peony: 2, tulip: 0, foliage: 3 })
  const [wrap, setWrap] = useState('kraft')
  const [note, setNote] = useState('')
  const [paused, setPaused] = useState(false)
  const [busy, setBusy] = useState(true)
  const [added, setAdded] = useState(false)
  const studio = useRef<Studio | null>(null)
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const w = WRAPS.find((x) => x.id === wrap)!
  const price = useMemo(() => stems.reduce((a, s) => a + s.price * (counts[s.id] ?? 0), 0) + w.price, [counts, w])
  const flowers = total - (counts.foliage ?? 0)
  const stemsCost = price - w.price
  const summary = stems.filter((s) => counts[s.id]).map((s) => `${counts[s.id]} ${s.name.toLowerCase()}`).join(', ')

  useEffect(() => {
    const t = setTimeout(() => studio.current?.showBouquet(stems.filter((s) => counts[s.id]).map((s) => ({ sp: s.species, variant: s.variant, n: counts[s.id] })), { a: w.a, b: w.b }), 220)
    return () => clearTimeout(t)
  }, [counts, w])

  const change = (id: string, d: number) => setCounts((c) => {
    const n = Math.max(0, Math.min(12, (c[id] ?? 0) + d))
    if (d > 0 && total >= MAX) return c
    return { ...c, [id]: n }
  })
  const add = () => {
    if (flowers < 1) return
    const key = 'bouquet-' + [...stems.map((s) => `${s.id}${counts[s.id] ?? 0}`), wrap].join('-')
    cart.addCustom({ key, name: 'Your own bouquet', price, qty: 1, img: '/img/bouquet-custom.webp', bg: '#1f2a22', note: `${summary} · ${w.name}${note.trim() ? ` · “${note.trim().slice(0, 60)}”` : ''}` })
    setAdded(true); setTimeout(() => setAdded(false), 1800)
  }

  return (
    <section id="builder" className="sec tone-light2 builder" data-tone="light" aria-labelledby="bb-h">
      <div className="wrap">
        <div className="sechead split">
          <div>
            <p className="eyebrow">Bouquet builder</p>
            <h2 id="bb-h" className="h2" style={{ marginTop: 22 }}>Make it <em className="it">yours</em></h2>
          </div>
          <p className="lede">Choose your stems, watch the bouquet take shape, and we will tie it by hand. Prices are per stem.</p>
        </div>
        <div className="bb">
          <div className={`bb__stage${busy ? ' is-busy' : ''}`}>
            <StudioView label="Preview of your bouquet. Drag to rotate." motion={reduce ? 0 : 1} paused={paused} onReady={(s) => { studio.current = s; s.showBouquet(stems.filter((x) => counts[x.id]).map((x) => ({ sp: x.species, variant: x.variant, n: counts[x.id] })), { a: w.a, b: w.b }) }} onBusy={setBusy} />
            {busy && <p className="ex__busy serif" role="status">Arranging…</p>}
            <div className="ex__ctl" role="group" aria-label="Preview controls">
              <button className="iconbtn" onClick={() => studio.current?.reset()} aria-label="Reset view"><Reset /></button>
              <button className="iconbtn" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? 'Resume rotation' : 'Pause rotation'}>{paused ? <Play /> : <Pause />}</button>
            </div>
            <p className="ex__hint" aria-hidden>Drag to turn</p>
            <div className="bb__cap" aria-hidden>
              <span className="eyebrow">Your arrangement</span>
              <p className="serif">{total ? summary : 'An empty vase, waiting'}</p>
              <p className="muted">Tied in {w.name.toLowerCase()}</p>
            </div>
          </div>
          <div className="bb__panel">
            <div className="bb__pre" role="group" aria-label="Start from a preset">
              <span className="eyebrow">Start from</span>
              {PRESETS.map((p) => <button key={p.name} className={`chip${same(counts, p.counts) ? ' on' : ''}`} aria-pressed={same(counts, p.counts)} onClick={() => setCounts(p.counts)}>{p.name}</button>)}
              <button className="chip" onClick={() => setCounts({ rose: 0, lily: 0, peony: 0, tulip: 0, foliage: 0 })} disabled={!total}>Clear</button>
            </div>
            <ul className="bb__stems">
              {stems.map((s) => (
                <li key={s.id} className={counts[s.id] ? 'on' : ''}>
                  <i className="sw" style={{ background: s.swatch }} aria-hidden />
                  <div><p className="serif">{s.name}</p><p className="muted">{s.note} · {rupee(s.price)} each</p></div>
                  <p className="bb__sub" aria-hidden>{counts[s.id] ? rupee(s.price * counts[s.id]) : ''}</p>
                  <div className="qty qty--sm" role="group" aria-label={`${s.name} stems`}>
                    <button onClick={() => change(s.id, -1)} aria-label={`Fewer ${s.name}`} disabled={!counts[s.id]}><Minus /></button>
                    <output key={counts[s.id] ?? 0} aria-live="polite" aria-label={`${s.name}: ${counts[s.id] ?? 0}`}>{counts[s.id] ?? 0}</output>
                    <button onClick={() => change(s.id, 1)} aria-label={`More ${s.name}`} disabled={total >= MAX}><Plus /></button>
                  </div>
                </li>
              ))}
            </ul>
            <fieldset className="wraps"><legend className="eyebrow">Wrapping</legend>
              {WRAPS.map((x) => (
                <label key={x.id} className={wrap === x.id ? 'on' : ''}><input type="radio" name="wrap" checked={wrap === x.id} onChange={() => setWrap(x.id)} /><i style={{ background: x.c }} />{x.name}<span className="muted">{x.price ? `+${rupee(x.price)}` : 'Included'}</span></label>
              ))}
            </fieldset>
            <div className="fld"><label htmlFor="bb-note">Handwritten note <span className="muted">(optional)</span></label><input id="bb-note" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Happy birthday, Maya" /></div>
            <div className="bb__tot">
              <div>
                <div className="bb__meter" role="img" aria-label={`${total} of ${MAX} stems`}><i style={{ width: `${(total / MAX) * 100}%` }} /></div>
                <p className="muted">{total} of {MAX} stems{total >= MAX ? ' · full' : ''}{w.price ? ` · stems ${rupee(stemsCost)} + wrap ${rupee(w.price)}` : ''}</p>
                <p className="serif bb__price" key={price}>{rupee(price)}</p>
              </div>
              <button className="btn btn--forest" onClick={add} disabled={flowers < 1}>{added ? 'Added to bag' : flowers < 1 ? 'Add a flower first' : 'Add to bag'}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
